import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
import { ConfigService } from "@nestjs/config";
import { Conversation, Message, UsageLog } from "./schemas";
import { AIService } from "./ai.service";
@Injectable()
export class ChatService {
  constructor(
    @InjectModel(Conversation.name) private conversations: Model<Conversation>,
    @InjectModel(Message.name) private messages: Model<Message>,
    @InjectModel(UsageLog.name) private usage: Model<UsageLog>,
    private ai: AIService,
    private config: ConfigService,
  ) {}
  async list(userId: string) {
    return this.conversations
      .find({ userId, isArchived: false })
      .sort({ updatedAt: -1 })
      .select("_id title createdAt updatedAt");
  }
  async create(userId: string) {
    return this.conversations.create({ userId, title: "New chat" });
  }
  async get(userId: string, id: string) {
    const c = await this.owned(userId, id);
    const messages = await this.messages
      .find({ conversationId: c._id })
      .sort({ createdAt: 1 })
      .limit(500);
    return { conversation: c, messages };
  }
  async rename(userId: string, id: string, title: string) {
    const c = await this.owned(userId, id);
    c.title = title.slice(0, 80);
    await c.save();
    return c;
  }
  async remove(userId: string, id: string) {
    const c = await this.owned(userId, id);
    await this.messages.deleteMany({ conversationId: c._id });
    await this.conversations.deleteOne({ _id: c._id });
    return { success: true };
  }
  async *send(
    userId: string,
    id: string,
    content: string,
  ): AsyncGenerator<string> {
    const c = await this.owned(userId, id);
    const text = content.trim();
    if (!text || text.length > 12000)
      throw new Error("Message must be between 1 and 12000 characters");
    await this.messages.create({
      conversationId: c._id,
      userId,
      role: "user",
      content: text,
    });
    if (c.title === "New chat") {
      c.title = text.slice(0, 48);
      await c.save();
    }
    const limit = Number(this.config.get("MAX_CONTEXT_MESSAGES", 16));
    const history = await this.messages
      .find({ conversationId: c._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    const prompt = history
      .reverse()
      .map((m) => ({ role: m.role, content: m.content }));
    const started = Date.now();
    let answer = "";
    try {
      for await (const chunk of this.ai.stream(prompt)) {
        answer += chunk;
        yield chunk;
      }
      if (!answer.trim())
        throw new Error("AI provider returned an empty response");
      await this.messages.create({
        conversationId: c._id,
        userId,
        role: "assistant",
        content: answer,
      });
      await this.usage.create({
        userId,
        conversationId: c._id,
        model: this.config.get("GEMINI_MODEL", "demo"),
        status: "success",
        responseTime: Date.now() - started,
      });
    } catch (e) {
      await this.usage.create({
        userId,
        conversationId: c._id,
        model: this.config.get("GEMINI_MODEL", "unknown"),
        status: "failed",
        responseTime: Date.now() - started,
      });
      throw e;
    }
  }
  private async owned(userId: string, id: string) {
    if (!Types.ObjectId.isValid(id))
      throw new NotFoundException("Conversation not found");
    const c = await this.conversations.findById(id);
    if (!c) throw new NotFoundException("Conversation not found");
    if (c.userId.toString() !== userId)
      throw new ForbiddenException("Not your conversation");
    return c;
  }
}
