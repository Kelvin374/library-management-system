import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { BorrowStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateBorrowRequestDto } from "./dto/create-borrow-request.dto";
import { UpdateBorrowRequestDto } from "./dto/update-borrow-request.dto";
import { calculateFine, FINE_RATE_PER_DAY } from "./fine-calculator";

const DEFAULT_LOAN_PERIOD_DAYS = 14;

interface FindAllParams {
  status?: BorrowStatus;
  userId?: number;
  page: number;
  limit: number;
}

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    const bookIds = this.resolveBookIds(dto);
    const uniqueBookIds = [...new Set(bookIds)];

    const books = await this.prisma.book.findMany({
      where: { id: { in: uniqueBookIds } },
      select: { id: true },
    });
    if (books.length !== uniqueBookIds.length) {
      const found = new Set(books.map((book) => book.id));
      const missing = uniqueBookIds.filter((id) => !found.has(id));
      throw new NotFoundException(`Book(s) not found: ${missing.join(", ")}`);
    }

    const dueDate = dto.dueDate ? this.parseDate(dto.dueDate) : this.addDays(new Date(), DEFAULT_LOAN_PERIOD_DAYS);

    const created = await this.prisma.$transaction(
      uniqueBookIds.map((bookId) =>
        this.prisma.borrowRequest.create({
          data: {
            userId,
            bookId,
            dueDate,
            notes: dto.notes,
            status: BorrowStatus.PENDING,
          },
          include: {
            book: { include: { genre: true } },
            user: { select: { id: true, email: true, name: true, role: true } },
          },
        }),
      ),
    );

    // A single book returns a single object; a reading list returns an array.
    return created.length === 1 ? created[0] : created;
  }

  async findAll({ status, userId, page, limit }: FindAllParams) {
    const take = Math.min(limit, 100);
    const skip = (page - 1) * take;

    const where: Prisma.BorrowRequestWhereInput = {};
    if (status) where.status = status;
    if (userId) where.userId = userId;

    const [data, total] = await this.prisma.$transaction([
      this.prisma.borrowRequest.findMany({
        where,
        skip,
        take,
        orderBy: { requestedAt: "desc" },
        include: {
          book: { include: { genre: true } },
          user: { select: { id: true, email: true, name: true, role: true } },
        },
      }),
      this.prisma.borrowRequest.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit: take, totalPages: Math.ceil(total / take) },
    };
  }

  findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      orderBy: { requestedAt: "desc" },
      include: {
        book: { include: { genre: true } },
        user: { select: { id: true, email: true, name: true, role: true } },
      },
    });
  }

  async findOne(id: number) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id },
      include: {
        book: { include: { genre: true } },
        user: { select: { id: true, email: true, name: true, role: true } },
      },
    });
    if (!request) throw new NotFoundException(`Borrow request ${id} not found`);
    return request;
  }

  async update(id: number, dto: UpdateBorrowRequestDto) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.borrowRequest.findUnique({
        where: { id },
        include: { book: true },
      });
      if (!existing) throw new NotFoundException(`Borrow request ${id} not found`);

      const data: Prisma.BorrowRequestUncheckedUpdateInput = {
        status: dto.status,
      };

      if (dto.notes !== undefined) data.notes = dto.notes;
      if (dto.dueDate) data.dueDate = this.parseDate(dto.dueDate);

      if (dto.status === BorrowStatus.RETURNED) {
        const returnDate = dto.returnDate ? this.parseDate(dto.returnDate) : new Date();
        const dueDate = dto.dueDate ? this.parseDate(dto.dueDate) : existing.dueDate;

        data.dueDate = dueDate;
        data.returnDate = returnDate;
        data.fineAmount = calculateFine(dueDate, returnDate, FINE_RATE_PER_DAY);
      } else {
        // Keep fine data meaningful if a request is moved away from RETURNED.
        data.returnDate = null;
        data.fineAmount = 0;
      }

      if (dto.status === BorrowStatus.APPROVED && !existing.approvedAt) {
        data.approvedAt = new Date();
      }

      // Keep the book's available-copy count in sync with the request state.
      const wasOnLoan = existing.status === BorrowStatus.APPROVED;
      const willBeOnLoan = dto.status === BorrowStatus.APPROVED;
      const copyDelta = wasOnLoan === willBeOnLoan ? 0 : willBeOnLoan ? -1 : 1;

      if (copyDelta === -1 && existing.book.availableCopies <= 0) {
        throw new ConflictException("No copies of this book are currently available");
      }

      const updated = await tx.borrowRequest.update({
        where: { id },
        data,
        include: {
          book: { include: { genre: true } },
          user: { select: { id: true, email: true, name: true, role: true } },
        },
      });

      if (copyDelta !== 0) {
        await tx.book.update({
          where: { id: existing.bookId },
          data: { availableCopies: { increment: copyDelta } },
        });
      }

      return updated;
    });
  }

  private resolveBookIds(dto: CreateBorrowRequestDto): number[] {
    if (dto.bookIds && dto.bookIds.length > 0) return dto.bookIds;
    if (dto.bookId) return [dto.bookId];
    throw new BadRequestException("bookId or bookIds is required");
  }

  private parseDate(value: string): Date {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(`Invalid date: ${value}`);
    }
    return date;
  }

  private addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }
}
