import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Types, HydratedDocument } from "mongoose";

export interface MessageSource {
  citation: number;
  documentId: string;
  fileName: string;
  chunkIndex: number;
  pageNumber?: number;
  excerpt: string;
}

@Schema({ timestamps: true })
export class Conversation {
  @Prop({ type: Types.ObjectId, required: true, index: true })
  userId: Types.ObjectId;
  @Prop({ default: "New chat" }) title: string;
  @Prop({ default: "" }) summary: string;
  @Prop({ default: false }) isArchived: boolean;
}
export type ConversationDocument = HydratedDocument<Conversation>;
export const ConversationSchema = SchemaFactory.createForClass(Conversation);
ConversationSchema.index({ userId: 1, updatedAt: -1 });
@Schema({ timestamps: true })
export class Message {
  @Prop({ type: Types.ObjectId, required: true, index: true })
  conversationId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true, index: true })
  userId: Types.ObjectId;
  @Prop({ enum: ["user", "assistant"], required: true }) role: string;
  @Prop({ required: true }) content: string;
  @Prop({ type: Object, default: {} }) tokenUsage: Record<string, number>;
  @Prop({
    type: [
      {
        citation: Number,
        documentId: String,
        fileName: String,
        chunkIndex: Number,
        pageNumber: Number,
        excerpt: String,
      },
    ],
    default: [],
  })
  sources: MessageSource[];
}
export type MessageDocument = HydratedDocument<Message>;
export const MessageSchema = SchemaFactory.createForClass(Message);
MessageSchema.index({ conversationId: 1, createdAt: 1 });

@Schema({ timestamps: true })
export class KnowledgeDocument {
  @Prop({ type: Types.ObjectId, required: true })
  userId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true })
  conversationId: Types.ObjectId;
  @Prop({ required: true }) originalName: string;
  @Prop({ required: true }) mimeType: string;
  @Prop({ required: true }) chunkCount: number;
  createdAt: Date;
  updatedAt: Date;
}
export type KnowledgeDocumentDocument = HydratedDocument<KnowledgeDocument>;
export const KnowledgeDocumentSchema =
  SchemaFactory.createForClass(KnowledgeDocument);
KnowledgeDocumentSchema.index({
  userId: 1,
  conversationId: 1,
  createdAt: -1,
});

@Schema({ timestamps: true })
export class KnowledgeChunk {
  @Prop({ type: Types.ObjectId, required: true })
  userId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true })
  conversationId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true })
  documentId: Types.ObjectId;
  @Prop({ required: true }) chunkIndex: number;
  @Prop() pageNumber?: number;
  @Prop({ required: true }) content: string;
  @Prop({ type: [Number], required: true }) embedding: number[];
}
export type KnowledgeChunkDocument = HydratedDocument<KnowledgeChunk>;
export const KnowledgeChunkSchema =
  SchemaFactory.createForClass(KnowledgeChunk);
KnowledgeChunkSchema.index({
  userId: 1,
  conversationId: 1,
  documentId: 1,
});

@Schema({ timestamps: true })
export class UsageLog {
  @Prop({ type: Types.ObjectId, required: true, index: true })
  userId: Types.ObjectId;
  @Prop({ type: Types.ObjectId }) conversationId: Types.ObjectId;
  @Prop() model: string;
  @Prop({ enum: ["success", "failed"] }) status: string;
  @Prop({ default: 0 }) inputTokens: number;
  @Prop({ default: 0 }) outputTokens: number;
  @Prop({ default: 0 }) responseTime: number;
}
export const UsageLogSchema = SchemaFactory.createForClass(UsageLog);
