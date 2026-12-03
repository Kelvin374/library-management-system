import {
  ArrayNotEmpty,
  IsArray,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateIf,
} from "class-validator";

export class CreateBorrowRequestDto {
  /**
   * A single book can be requested on its own. `bookIds` is supported so a
   * whole reading list can be submitted in one request.
   */
  @ValidateIf((dto: CreateBorrowRequestDto) => !dto.bookIds || dto.bookIds.length === 0)
  @IsInt()
  @Min(1)
  bookId?: number;

  @ValidateIf((dto: CreateBorrowRequestDto) => !dto.bookId)
  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  @Min(1, { each: true })
  bookIds?: number[];

  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
