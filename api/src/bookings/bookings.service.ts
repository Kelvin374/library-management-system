import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { BookingStatus, Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateBookingDto } from "./dto/create-booking.dto";
import { UpdateBookingDto } from "./dto/update-booking.dto";

interface FindAllParams {
  spaceId?: number;
  date?: string;
  status?: BookingStatus;
  userId?: number;
  page: number;
  limit: number;
}

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBookingDto) {
    if (dto.endTime <= dto.startTime) {
      throw new BadRequestException("endTime must be later than startTime");
    }

    const date = this.toDateOnly(dto.date);

    const space = await this.prisma.space.findUnique({ where: { id: dto.spaceId } });
    if (!space) throw new NotFoundException(`Space ${dto.spaceId} not found`);
    if (!space.isActive) throw new BadRequestException(`Space ${dto.spaceId} is not available for booking`);

    // Server-side overlap check: an existing booking conflicts when it starts
    // before the new booking ends and finishes after the new booking starts.
    const conflict = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        date,
        status: { not: BookingStatus.CANCELLED },
        startTime: { lt: dto.endTime },
        endTime: { gt: dto.startTime },
      },
    });

    if (conflict) {
      throw new ConflictException(
        `Space ${dto.spaceId} is already booked from ${conflict.startTime} to ${conflict.endTime} on that date`,
      );
    }

    return this.prisma.booking.create({
      data: {
        userId,
        spaceId: dto.spaceId,
        date,
        startTime: dto.startTime,
        endTime: dto.endTime,
        attendees: dto.attendees ?? 1,
        purpose: dto.purpose,
        status: BookingStatus.CONFIRMED,
      },
      include: {
        space: true,
        user: { select: { id: true, email: true, name: true, role: true } },
      },
    });
  }

  async findAll({ spaceId, date, status, userId, page, limit }: FindAllParams) {
    const take = Math.min(limit, 100);
    const skip = (page - 1) * take;

    const where: Prisma.BookingWhereInput = {};
    if (spaceId) where.spaceId = spaceId;
    if (date) where.date = this.toDateOnly(date);
    if (status) where.status = status;
    if (userId) where.userId = userId;

    const [data, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        skip,
        take,
        orderBy: [{ date: "desc" }, { startTime: "asc" }],
        include: {
          space: true,
          user: { select: { id: true, email: true, name: true, role: true } },
        },
      }),
      this.prisma.booking.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit: take, totalPages: Math.ceil(total / take) },
    };
  }

  findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: [{ date: "desc" }, { startTime: "asc" }],
      include: { space: true },
    });
  }

  async findOne(id: number) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        space: true,
        user: { select: { id: true, email: true, name: true, role: true } },
      },
    });
    if (!booking) throw new NotFoundException(`Booking ${id} not found`);
    return booking;
  }

  listSpaces() {
    return this.prisma.space.findMany({
      where: { isActive: true },
      orderBy: { id: "asc" },
    });
  }

  async update(id: number, dto: UpdateBookingDto) {
    const existing = await this.prisma.booking.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Booking ${id} not found`);

    // Prevent re-activating a cancelled booking if another active booking overlaps that slot.
    if (
      existing.status === BookingStatus.CANCELLED &&
      dto.status !== BookingStatus.CANCELLED
    ) {
      const conflict = await this.prisma.booking.findFirst({
        where: {
          id: { not: id },
          spaceId: existing.spaceId,
          date: existing.date,
          status: { not: BookingStatus.CANCELLED },
          startTime: { lt: existing.endTime },
          endTime: { gt: existing.startTime },
        },
      });
      if (conflict) {
        throw new ConflictException(
          `Space ${existing.spaceId} is already booked from ${conflict.startTime} to ${conflict.endTime} on that date`,
        );
      }
    }

    const data: Prisma.BookingUncheckedUpdateInput = {
      status: dto.status,
    };
    if (dto.attendees !== undefined) data.attendees = dto.attendees;
    if (dto.purpose !== undefined) data.purpose = dto.purpose;

    return this.prisma.booking.update({
      where: { id },
      data,
      include: {
        space: true,
        user: { select: { id: true, email: true, name: true, role: true } },
      },
    });
  }

  private toDateOnly(value: string): Date {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (!match) throw new BadRequestException(`Invalid date: ${value}`);

    const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    if (Number.isNaN(date.getTime())) throw new BadRequestException(`Invalid date: ${value}`);
    return date;
  }
}
