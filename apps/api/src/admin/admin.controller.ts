import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { User } from "../users/user.schema";
import { Conversation, Message, UsageLog } from "../chat/schemas";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { AdminGuard } from "../common/guards/admin.guard";
@Controller("admin")
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminController {
  constructor(
    @InjectModel(User.name) private users: Model<User>,
    @InjectModel(Conversation.name) private chats: Model<Conversation>,
    @InjectModel(Message.name) private messages: Model<Message>,
    @InjectModel(UsageLog.name) private usage: Model<UsageLog>,
  ) {}
  @Get("dashboard") async dashboard() {
    const [users, conversations, messages, usageToday, failures] =
      await Promise.all([
        this.users.countDocuments(),
        this.chats.countDocuments(),
        this.messages.countDocuments(),
        this.usage.countDocuments({
          createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        }),
        this.usage.countDocuments({ status: "failed" }),
      ]);
    return { users, conversations, messages, usageToday, failures };
  }
  @Get("users") async listUsers(@Query("page") page = "1") {
    const p = Math.max(1, Number(page) || 1),
      limit = 20;
    const [items, total] = await Promise.all([
      this.users
        .find()
        .select("-passwordHash")
        .sort({ createdAt: -1 })
        .skip((p - 1) * limit)
        .limit(limit),
      this.users.countDocuments(),
    ]);
    return { items, total, page: p, pages: Math.ceil(total / limit) };
  }
  @Patch("users/:id/status") async setStatus(
    @Param("id") id: string,
    @Body() body: { isActive: boolean },
  ) {
    return this.users
      .findByIdAndUpdate(
        id,
        { isActive: Boolean(body.isActive) },
        { new: true },
      )
      .select("-passwordHash");
  }
  @Get("usage") async usageStats() {
    return this.usage.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          avgResponseTime: { $avg: "$responseTime" },
        },
      },
    ]);
  }
}
