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
  @Get("documents") listDocuments(@Req() req: Request) {
    return this.knowledge.list((req as any).user.sub);
  }
  @Post("documents")
  @UseInterceptors(
    FileInterceptor("file", { limits: { fileSize: 5 * 1024 * 1024 } }),
  )
  uploadDocument(
    @Req() req: Request,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    if (!file) {
      throw new BadRequestException("Choose a PDF, TXT, or Markdown file.");
    }
    return this.knowledge.ingest((req as any).user.sub, file);
  }
  @Delete("documents/:id") removeDocument(
    @Req() req: Request,
    @Param("id") id: string,
  ) {
    return this.knowledge.remove((req as any).user.sub, id);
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
