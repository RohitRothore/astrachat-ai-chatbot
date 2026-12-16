import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types, HydratedDocument } from 'mongoose';
@Schema({ timestamps: true })
export class Conversation {
  @Prop({ type: Types.ObjectId, required: true, index: true }) userId: Types.ObjectId;
  @Prop({ default: 'New chat' }) title: string;
  @Prop({ default: '' }) summary: string;
  @Prop({ default: false }) isArchived: boolean;
}
export type ConversationDocument = HydratedDocument<Conversation>;
export const ConversationSchema = SchemaFactory.createForClass(Conversation);
ConversationSchema.index({ userId: 1, updatedAt: -1 });
@Schema({ timestamps: true })
export class Message {
  @Prop({ type: Types.ObjectId, required: true, index: true }) conversationId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true, index: true }) userId: Types.ObjectId;
  @Prop({ enum: ['user', 'assistant'], required: true }) role: string;
  @Prop({ required: true }) content: string;
  @Prop({ type: Object, default: {} }) tokenUsage: Record<string, number>;
}
export type MessageDocument = HydratedDocument<Message>;
export const MessageSchema = SchemaFactory.createForClass(Message);
MessageSchema.index({ conversationId: 1, createdAt: 1 });
@Schema({ timestamps: true })
export class UsageLog {
  @Prop({ type: Types.ObjectId, required: true, index: true }) userId: Types.ObjectId;
  @Prop({ type: Types.ObjectId }) conversationId: Types.ObjectId;
  @Prop() model: string;
  @Prop({ enum: ['success', 'failed'] }) status: string;
  @Prop({ default: 0 }) inputTokens: number;
  @Prop({ default: 0 }) outputTokens: number;
  @Prop({ default: 0 }) responseTime: number;
}
export const UsageLogSchema = SchemaFactory.createForClass(UsageLog);
