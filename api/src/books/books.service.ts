import {
  BadRequestException, ConflictException, Injectable, NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateBookDto } from "./dto/create-book.dto";
import { UpdateBookDto } from "./dto/update-book.dto";

interface FindAllParams {
  genreId?: number;
  search?: string;
  page: number;
  limit: number;
}

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll({ genreId, search, page, limit }: FindAllParams) {
    const take = Math.min(limit, 100); // cap page size
    const skip = (page - 1) * take;

    // Build the where clause only from the filters that were provided.
    const where: Prisma.BookWhereInput = {};
    if (genreId) where.genreId = genreId;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { author: { contains: search, mode: "insensitive" } },
      ];
    }

    const [data, total] = await this.prisma.$transaction([
      this.prisma.book.findMany({
        where,
        skip,
        take,
        orderBy: { id: "asc" },
        include: { genre: true },
      }),
      this.prisma.book.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit: take, totalPages: Math.ceil(total / take) },
    };
  }

  async findOne(id: number) {
    const book = await this.prisma.book.findUnique({
      where: { id },
      include: { genre: true },
    });
    if (!book) throw new NotFoundException(`Book ${id} not found`);
    return book;
  }

  async create(dto: CreateBookDto) {
    try {
      return await this.prisma.book.create({
        data: { ...dto, availableCopies: dto.totalCopies },
        include: { genre: true },
      });
    } catch (e) {
      throw this.toHttpError(e);
    }
  }

  async update(id: number, dto: UpdateBookDto) {
    const existing = await this.findOne(id);
    const data: Prisma.BookUncheckedUpdateInput = { ...dto };

    // Keep availableCopies consistent when the total changes.
    if (dto.totalCopies !== undefined) {
      const available = existing.availableCopies + (dto.totalCopies - existing.totalCopies);
      if (available < 0) {
        throw new BadRequestException(
          "totalCopies is lower than the number of copies currently on loan",
        );
      }
      data.availableCopies = available;
    }

    try {
      return await this.prisma.book.update({ where: { id }, data, include: { genre: true } });
    } catch (e) {
      throw this.toHttpError(e);
    }
  }

  async remove(id: number) {
    await this.findOne(id); // 404 if missing
    return this.prisma.book.delete({ where: { id } });
  }

  private toHttpError(e: unknown): unknown {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2002") return new ConflictException("A book with that ISBN already exists");
      if (e.code === "P2003") return new BadRequestException("genreId does not match an existing genre");
    }
    return e;
  }
}