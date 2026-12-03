import { BookingStatus } from "@prisma/client";
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from "class-validator";

export class UpdateBookingDto {
  @IsEnum(BookingStatus)
  status: BookingStatus;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  attendees?: number;

  @IsOptional()
  @IsString()
  purpose?: string;
}
