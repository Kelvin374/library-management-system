import { Module } from "@nestjs/common";
import { BookingsController } from "./bookings.controller";
import { BookingsService } from "./bookings.service";
import { SpacesController } from "./spaces.controller";

@Module({
  controllers: [BookingsController, SpacesController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
