import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { JwtModule } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { User, UserSchema } from "../users/user.schema";
import {
  Conversation,
  ConversationSchema,
  Message,
  MessageSchema,
  UsageLog,
  UsageLogSchema,
} from "../chat/schemas";
import { AdminController } from "./admin.controller";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { AdminGuard } from "../common/guards/admin.guard";
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({
        secret: c.get<string>("JWT_SECRET"),
      }),
    }),
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Conversation.name, schema: ConversationSchema },
      { name: Message.name, schema: MessageSchema },
      { name: UsageLog.name, schema: UsageLogSchema },
    ]),
  ],
  controllers: [AdminController],
  providers: [JwtAuthGuard, AdminGuard],
})
export class AdminModule {}
