import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { JwtModule } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { ConfigModule } from "@nestjs/config";
import {
  Conversation,
  ConversationSchema,
  Message,
  MessageSchema,
  UsageLog,
  UsageLogSchema,
  KnowledgeDocument,
  KnowledgeDocumentSchema,
  KnowledgeChunk,
  KnowledgeChunkSchema,
} from "./schemas";
import { ChatController } from "./chat.controller";
import { ChatService } from "./chat.service";
import { AIService } from "./ai.service";
import { KnowledgeService } from "./knowledge.service";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
@Module({
  imports: [
    ConfigModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({
        secret: c.get<string>("JWT_SECRET"),
      }),
    }),
    MongooseModule.forFeature([
      { name: Conversation.name, schema: ConversationSchema },
      { name: Message.name, schema: MessageSchema },
      { name: UsageLog.name, schema: UsageLogSchema },
      { name: KnowledgeDocument.name, schema: KnowledgeDocumentSchema },
      { name: KnowledgeChunk.name, schema: KnowledgeChunkSchema },
    ]),
  ],
  controllers: [ChatController],
  providers: [ChatService, AIService, KnowledgeService, JwtAuthGuard],
})
export class ChatModule {}
