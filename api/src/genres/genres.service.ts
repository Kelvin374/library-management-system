import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateGenreDto } from "./dto/create-genre.dto";
import { UpdateGenreDto } from "./dto/update-genre.dto";

@Injectable()
export class GenresService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateGenreDto) {
    try {
      return await this.prisma.genre.create({ data: dto });
    } catch (e) {
      throw this.toHttpError(e);
    }
  }

  findAll() {
    return this.prisma.genre.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { books: true } } },
    });
  }

  async findOne(id: number) {
    const genre = await this.prisma.genre.findUnique({
      where: { id },
      include: { books: true },
    });
    if (!genre) throw new NotFoundException(`Genre ${id} not found`);
    return genre;
  }

  async update(id: number, dto: UpdateGenreDto) {
    try {
      return await this.prisma.genre.update({ where: { id }, data: dto });
    } catch (e) {
      throw this.toHttpError(e, id);
    }
  }

  async remove(id: number) {
    try {
      return await this.prisma.genre.delete({ where: { id } });
    } catch (e) {
      throw this.toHttpError(e, id);
    }
  }

  // Translates Prisma error codes into meaningful HTTP errors.
  private toHttpError(e: unknown, id?: number): unknown {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2002") {
        return new ConflictException("A genre with that name or slug already exists");
      }
      if (e.code === "P2025") {
        return new NotFoundException(`Genre ${id} not found`);
      }
      if (e.code === "P2003") {
        return new ConflictException("This genre still has books. Move or delete them first.");
      }
    }
    return e;
  }
}