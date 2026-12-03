import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { BookingStatus, Role } from "@prisma/client";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { BookingsService } from "./bookings.service";
import { CreateBookingDto } from "./dto/create-booking.dto";
import { UpdateBookingDto } from "./dto/update-booking.dto";

interface AuthenticatedRequest {
  user: { id: number; email: string; name: string; role: Role };
}

function parseOptionalInt(value: string | undefined, name: string): number | undefined {
  if (value === undefined || value === "") return undefined;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw new BadRequestException(`${name} must be a positive integer`);
  }
  return n;
}

function parseOptionalStatus(value: string | undefined): BookingStatus | undefined {
  if (value === undefined || value === "") return undefined;
  if (!Object.values(BookingStatus).includes(value as BookingStatus)) {
    throw new BadRequestException(`status must be one of: ${Object.values(BookingStatus).join(", ")}`);
  }
  return value as BookingStatus;
}

@Controller("bookings")
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateBookingDto) {
    return this.bookingsService.create(req.user.id, dto);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  findMine(@Req() req: AuthenticatedRequest) {
    return this.bookingsService.findMine(req.user.id);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LIBRARIAN)
  findAll(
    @Query("spaceId") spaceId?: string,
    @Query("date") date?: string,
    @Query("status") status?: string,
    @Query("userId") userId?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.bookingsService.findAll({
      spaceId: parseOptionalInt(spaceId, "spaceId"),
      date: date?.trim() || undefined,
      status: parseOptionalStatus(status),
      userId: parseOptionalInt(userId, "userId"),
      page: parseOptionalInt(page, "page") ?? 1,
      limit: parseOptionalInt(limit, "limit") ?? 20,
    });
  }

  @Get(":id")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LIBRARIAN)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.bookingsService.findOne(id);
  }

  @Patch(":id")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LIBRARIAN)
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateBookingDto) {
    return this.bookingsService.update(id, dto);
  }
}
