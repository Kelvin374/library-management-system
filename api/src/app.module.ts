import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { BooksModule } from "./books/books.module";
import { GenresModule } from "./genres/genres.module";
import { BorrowRequestsModule } from "./borrow-requests/borrow-requests.module";
import { BookingsModule } from "./bookings/bookings.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    BooksModule,
    GenresModule,
    BorrowRequestsModule,
    BookingsModule,
  ],
})
export class AppModule {}

