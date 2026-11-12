import { Controller, Get, Req, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@Controller("users")
export class UsersController {
  @UseGuards(JwtAuthGuard)
  @Get("profile")
  getProfile(@Req() req: { user: { id: number; email: string; name: string; role: Role } }) {
    return req.user; // set by JwtStrategy.validate(); contains no password
  }
}