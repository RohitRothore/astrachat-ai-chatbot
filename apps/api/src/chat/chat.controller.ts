import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { IsString, MaxLength, MinLength } from "class-validator";
import { Request, Response } from "express";
import { ChatService } from "./chat.service";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { KnowledgeService } from "./knowledge.service";
class SendDto {
  @IsString() @MinLength(1) @MaxLength(12000) message: string;
}
class RenameDto {
  @IsString() @MinLength(1) @MaxLength(80) title: string;
}
@Controller("chat")
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(
    private chat: ChatService,
    private knowledge: KnowledgeService,
  ) {}
  @Get("conversations/:id/documents")
  async listDocuments(@Req() req: Request, @Param("id") id: string) {
    const userId = (req as any).user.sub;
    await this.chat.assertOwned(userId, id);
    return this.knowledge.list(userId, id);
  }
  @Post("conversations/:id/documents")
  @UseInterceptors(
    FileInterceptor("file", { limits: { fileSize: 5 * 1024 * 1024 } }),
  )
  async uploadDocument(
    @Req() req: Request,
    @Param("id") id: string,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    if (!file) {
      throw new BadRequestException("Choose a PDF, TXT, or Markdown file.");
    }
    const userId = (req as any).user.sub;
    await this.chat.assertOwned(userId, id);
    return this.knowledge.ingest(userId, id, file);
  }
  @Delete("conversations/:id/documents/:documentId")
  async removeDocument(
    @Req() req: Request,
    @Param("id") id: string,
    @Param("documentId") documentId: string,
  ) {
    const userId = (req as any).user.sub;
    await this.chat.assertOwned(userId, id);
    return this.knowledge.remove(userId, id, documentId);
  }
  @Get("conversations") list(@Req() req: Request) {
    return this.chat.list((req as any).user.sub);
  }
  @Post("conversations") create(@Req() req: Request) {
    return this.chat.create((req as any).user.sub);
  }
  @Get("conversations/:id") get(@Req() req: Request, @Param("id") id: string) {
    return this.chat.get((req as any).user.sub, id);
  }
  @Patch("conversations/:id") rename(
    @Req() req: Request,
    @Param("id") id: string,
    @Body() dto: RenameDto,
  ) {
    return this.chat.rename((req as any).user.sub, id, dto.title);
  }
  @Delete("conversations/:id") remove(
    @Req() req: Request,
    @Param("id") id: string,
  ) {
    return this.chat.remove((req as any).user.sub, id);
  }
  @Post("conversations/:id/messages")
  async send(
    @Req() req: Request,
    @Param("id") id: string,
    @Body() dto: SendDto,
    @Res() res: Response,
  ) {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();
    try {
      for await (const event of this.chat.send(
        (req as any).user.sub,
        id,
        dto.message,
      )) {
        if (event.type === "text") {
          res.write(`data: ${JSON.stringify({ text: event.text })}\n\n`);
        } else {
          res.write(
            `event: sources\ndata: ${JSON.stringify({ sources: event.sources })}\n\n`,
          );
        }
      }
      res.write("data: [DONE]\n\n");
    } catch (e: any) {
      res.write(
        `event: error\ndata: ${JSON.stringify({ message: e.message || "Chat failed" })}\n\n`,
      );
    } finally {
      res.end();
    }
  }
}
