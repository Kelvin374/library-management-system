import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from "class-validator";

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CreateBookingDto {
  @IsInt()
  @Min(1)
  spaceId: number;

  @IsDateString()
  date: string;

  @Matches(TIME_PATTERN, { message: "startTime must use HH:mm (24-hour) format" })
  startTime: string;

  @Matches(TIME_PATTERN, { message: "endTime must use HH:mm (24-hour) format" })
  endTime: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  attendees?: number;

  @IsOptional()
  @IsString()
  purpose?: string;
}
