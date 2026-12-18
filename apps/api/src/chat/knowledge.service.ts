import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
import { PDFParse } from "pdf-parse";
import { AIService } from "./ai.service";
import { KnowledgeChunk, KnowledgeDocument, MessageSource } from "./schemas";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_TEXT_LENGTH = 100_000;
const MAX_CHUNKS_PER_DOCUMENT = 100;
const MAX_DOCUMENTS_PER_CONVERSATION = 10;
const CHUNK_SIZE = 1200;
const CHUNK_OVERLAP = 200;
const MAX_RETRIEVED_CHUNKS = 4;
const MIN_SIMILARITY = 0.3;

interface ExtractedPage {
  pageNumber?: number;
  text: string;
}

interface SearchSource extends MessageSource {
  content: string;
  similarity: number;
}

function splitPage(
  page: ExtractedPage,
  startIndex: number,
): Array<{
  chunkIndex: number;
  pageNumber?: number;
  content: string;
}> {
  const text = page.text
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const chunks: Array<{
    chunkIndex: number;
    pageNumber?: number;
    content: string;
  }> = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + CHUNK_SIZE, text.length);
    if (end < text.length) {
      const boundary = Math.max(
        text.lastIndexOf(" ", end),
        text.lastIndexOf("\n", end),
      );
      if (boundary > start + CHUNK_SIZE * 0.7) end = boundary;
    }

    const content = text.slice(start, end).trim();
    if (content) {
      chunks.push({
        chunkIndex: startIndex + chunks.length,
        pageNumber: page.pageNumber,
        content,
      });
    }
    if (end >= text.length) break;
    start = Math.max(start + 1, end - CHUNK_OVERLAP);
  }

  return chunks;
}

function cosineSimilarity(left: number[], right: number[]): number {
  if (left.length !== right.length || left.length === 0) return 0;
  let dot = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;
  for (let index = 0; index < left.length; index += 1) {
    dot += left[index] * right[index];
    leftMagnitude += left[index] ** 2;
    rightMagnitude += right[index] ** 2;
  }
  const denominator = Math.sqrt(leftMagnitude * rightMagnitude);
  return denominator ? dot / denominator : 0;
}

@Injectable()
export class KnowledgeService {
  constructor(
    @InjectModel(KnowledgeDocument.name)
    private documents: Model<KnowledgeDocument>,
    @InjectModel(KnowledgeChunk.name)
    private chunks: Model<KnowledgeChunk>,
    private ai: AIService,
  ) {}

  async list(userId: string, conversationId: string) {
    return this.documents
      .find({ userId, conversationId })
      .sort({ createdAt: -1 })
      .select("_id originalName mimeType chunkCount createdAt")
      .lean();
  }

  async ingest(
    userId: string,
    conversationId: string,
    file: Express.Multer.File,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException(
        "Choose a non-empty PDF, TXT, or Markdown file.",
      );
    }
    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException("Files must be 5 MB or smaller.");
    }

    const originalName = file.originalname
      .replace(/\\/g, "/")
      .split("/")
      .pop()
      ?.replace(/[\u0000-\u001f\u007f]/g, "")
      .slice(0, 120);
    const extension = originalName?.toLowerCase().split(".").pop();
    if (
      !originalName ||
      !extension ||
      !["pdf", "txt", "md", "markdown"].includes(extension)
    ) {
      throw new BadRequestException(
        "Only PDF, TXT, and Markdown files are supported.",
      );
    }

    if (
      (await this.documents.countDocuments({ userId, conversationId })) >=
      MAX_DOCUMENTS_PER_CONVERSATION
    ) {
      throw new ConflictException(
        `You can upload up to ${MAX_DOCUMENTS_PER_CONVERSATION} documents per conversation.`,
      );
    }

    const pages = await this.extractPages(file, extension);
    const textLength = pages.reduce(
      (total, page) => total + page.text.length,
      0,
    );
    if (textLength > MAX_TEXT_LENGTH) {
      throw new BadRequestException(
        "This document contains too much text. The maximum is 100,000 characters.",
      );
    }

    const chunks: ReturnType<typeof splitPage> = [];
    for (const page of pages) {
      chunks.push(...splitPage(page, chunks.length));
    }
    if (!chunks.length) {
      throw new BadRequestException(
        "No readable text was found in this document. Scanned PDFs are not supported.",
      );
    }
    if (chunks.length > MAX_CHUNKS_PER_DOCUMENT) {
      throw new BadRequestException(
        `This document is too long to index. It must fit within ${MAX_CHUNKS_PER_DOCUMENT} text passages.`,
      );
    }

    const embeddings = await this.ai.embed(
      chunks.map((chunk) => `Document: ${originalName}\n${chunk.content}`),
      "RETRIEVAL_DOCUMENT",
    );
    const document = await this.documents.create({
      userId,
      conversationId,
      originalName,
      mimeType:
        extension === "pdf"
          ? "application/pdf"
          : extension === "txt"
            ? "text/plain"
            : "text/markdown",
      chunkCount: chunks.length,
    });

    try {
      await this.chunks.insertMany(
        chunks.map((chunk, index) => ({
          userId,
          conversationId,
          documentId: document._id,
          chunkIndex: chunk.chunkIndex,
          pageNumber: chunk.pageNumber,
          content: chunk.content,
          embedding: embeddings[index],
        })),
      );
    } catch (error) {
      await this.chunks.deleteMany({
        documentId: document._id,
        userId,
        conversationId,
      });
      await this.documents.deleteOne({
        _id: document._id,
        userId,
        conversationId,
      });
      throw error;
    }

    return {
      _id: document._id,
      originalName: document.originalName,
      mimeType: document.mimeType,
      chunkCount: document.chunkCount,
      createdAt: document.createdAt,
    };
  }

  async remove(
    userId: string,
    conversationId: string,
    documentId: string,
  ) {
    if (!Types.ObjectId.isValid(documentId)) {
      throw new NotFoundException("Document not found.");
    }
    const document = await this.documents.findOne({
      _id: documentId,
      userId,
      conversationId,
    });
    if (!document) throw new NotFoundException("Document not found.");

    await this.chunks.deleteMany({
      documentId: document._id,
      userId,
      conversationId,
    });
    await this.documents.deleteOne({
      _id: document._id,
      userId,
      conversationId,
    });
    return { success: true };
  }

  async removeConversation(userId: string, conversationId: string) {
    await this.chunks.deleteMany({ userId, conversationId });
    await this.documents.deleteMany({ userId, conversationId });
  }

  async search(
    userId: string,
    conversationId: string,
    query: string,
  ): Promise<SearchSource[]> {
    const documents = await this.chunks
      .find({ userId, conversationId })
      .select("documentId chunkIndex pageNumber content embedding")
      .lean();
    if (!documents.length) return [];

    const [queryEmbedding] = await this.ai.embed([query], "RETRIEVAL_QUERY");
    const ranked = documents
      .map((chunk) => ({
        chunk,
        similarity: cosineSimilarity(queryEmbedding, chunk.embedding),
      }))
      .filter((result) => result.similarity >= MIN_SIMILARITY)
      .sort((left, right) => right.similarity - left.similarity)
      .slice(0, MAX_RETRIEVED_CHUNKS);
    if (!ranked.length) return [];

    const documentIds = [
      ...new Set(ranked.map(({ chunk }) => chunk.documentId)),
    ];
    const documentNames = await this.documents
      .find({ _id: { $in: documentIds }, userId, conversationId })
      .select("_id originalName")
      .lean();
    const namesById = new Map(
      documentNames.map((document) => [
        document._id.toString(),
        document.originalName,
      ]),
    );

    return ranked.flatMap(({ chunk, similarity }, index) => {
      const documentId = chunk.documentId.toString();
      const fileName = namesById.get(documentId);
      if (!fileName) return [];
      return [
        {
          citation: index + 1,
          documentId,
          fileName,
          chunkIndex: chunk.chunkIndex,
          pageNumber: chunk.pageNumber,
          excerpt: chunk.content.slice(0, 360),
          content: chunk.content,
          similarity,
        },
      ];
    });
  }

  private async extractPages(
    file: Express.Multer.File,
    extension: string,
  ): Promise<ExtractedPage[]> {
    if (extension === "pdf") {
      if (file.buffer.subarray(0, 5).toString() !== "%PDF-") {
        throw new BadRequestException("The selected file is not a valid PDF.");
      }
      const parser = new PDFParse({ data: file.buffer });
      try {
        const result = await parser.getText();
        return result.pages.map((page) => ({
          pageNumber: page.num,
          text: page.text,
        }));
      } catch {
        throw new BadRequestException(
          "Could not read this PDF. It may be damaged or password-protected.",
        );
      } finally {
        await parser.destroy();
      }
    }

    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(
        file.buffer,
      );
      if (text.includes("\0")) {
        throw new BadRequestException(
          "The selected file is not valid UTF-8 text.",
        );
      }
      return [{ text }];
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      if (error instanceof TypeError) {
        throw new BadRequestException("Text files must use UTF-8 encoding.");
      }
      throw error;
    }
  }
}
