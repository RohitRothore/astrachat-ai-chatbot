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
} from "@nestjs/common";
import { IsString, MaxLength, MinLength } from "class-validator";
import { Request, Response } from "express";
import { ChatService } from "./chat.service";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
class SendDto {
  @IsString() @MinLength(1) @MaxLength(12000) message: string;
}
class RenameDto {
  @IsString() @MinLength(1) @MaxLength(80) title: string;
}
@Controller("chat")
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private chat: ChatService) {}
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
      for await (const chunk of this.chat.send(
        (req as any).user.sub,
        id,
        dto.message,
      )) {
        res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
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
