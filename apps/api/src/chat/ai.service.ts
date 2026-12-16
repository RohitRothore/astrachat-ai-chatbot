import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
@Injectable()
export class AIService {
  constructor(private config: ConfigService) {}
  async *stream(
    messages: { role: string; content: string }[],
  ): AsyncGenerator<string> {
    const key = this.config.get<string>("GEMINI_API_KEY");
    if (!key) {
      const last = messages[messages.length - 1]?.content || "";
      const demo = `Demo mode: I received your message: "${last}". Add GEMINI_API_KEY in apps/api/.env to enable live AI responses.`;
      for (const part of demo.match(/.{1,18}/g) || []) {
        yield part;
        await new Promise((r) => setTimeout(r, 25));
      }
      return;
    }
    const model = this.config.get("GEMINI_MODEL", "gemini-2.0-flash");
    const contents = messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${key}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents }),
      },
    );
    if (!response.ok || !response.body)
      throw new Error(
        `AI provider error: ${response.status} ${await response.text()}`,
      );
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    const readEvent = (event: string) => {
      const line = event.split(/\r?\n/).find((x) => x.startsWith("data:"));
      if (!line) return "";
      try {
        const payload = JSON.parse(line.slice(5).trim());
        return (
          payload.candidates?.[0]?.content?.parts
            ?.map((p: any) => p.text || "")
            .join("") || ""
        );
      } catch {
        /* Ignore non-JSON keepalive frames. */
      }
      return "";
    };
    while (true) {
      const { value, done } = await reader.read();
      if (done) {
        buffer += decoder.decode();
        break;
      }
      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split(/\r?\n\r?\n/);
      buffer = events.pop() || "";
      for (const event of events) {
        const text = readEvent(event);
        if (text) yield text;
      }
    }
    const text = readEvent(buffer);
    if (text) yield text;
  }
}
