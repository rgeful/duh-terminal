import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

export const runtime = "edge";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

/* ---------- utils ---------- */

function errMsg(e: unknown) {
  return e instanceof Error ? e.message : typeof e === "string" ? e : String(e);
}

// Narrow a generic object to the minimal UI message we care about.
type UIRole = "user" | "assistant" | "system";
type UIMessage = { role: UIRole; content: unknown };

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function isUIMessage(v: unknown): v is UIMessage {
  if (!isRecord(v)) return false;
  const role = v.role;
  return (
    (role === "user" || role === "assistant" || role === "system") &&
    "content" in v
  );
}

/**
 * Normalize the request body to an OpenAI `messages` array.
 * Supports either:
 *  - { prompt: string }
 *  - { messages: Array<{ role: "user"|"assistant"|"system", content: string }> }
 */
function normalizeMessages(body: unknown): ChatCompletionMessageParam[] | null {
  const system = (
    `You are "DuhTerminal" — a terse assistant for simple, quick answers.
- Keep answers short: max 2 short sentences or up to 6 compact bullets.
- Plain text only (no markdown/emojis).
- If too deep or open-ended: reply exactly "This tool is for quick answers only."`
  ).trim();

  if (!isRecord(body)) return null;

  // 1) { prompt: string }
  if (typeof body.prompt === "string" && body.prompt.trim().length > 0) {
    return [
      { role: "system", content: system },
      { role: "user", content: body.prompt.trim() },
    ];
  }

  // 2) { messages: UIMessage[] }
  if (Array.isArray(body.messages) && body.messages.length > 0) {
    const mapped = body.messages
      .filter(isUIMessage)
      .map<ChatCompletionMessageParam>((m) => ({
        role: m.role,
        content: String(m.content ?? ""),
      }));

    const hasSystem = mapped.some((m) => m.role === "system");
    return hasSystem ? mapped : [{ role: "system", content: system }, ...mapped];
  }

  return null;
}

/* ---------- handler ---------- */

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const messages = normalizeMessages(body);

    if (!messages) {
      return new Response("Bad request", { status: 400 });
    }

    // ✅ messages is now strongly typed as ChatCompletionMessageParam[]
    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      stream: true,
      temperature: 0.2,
      max_tokens: 140,
      messages,
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const part of completion) {
            const delta = part.choices?.[0]?.delta?.content || "";
            if (delta) controller.enqueue(encoder.encode(delta));
          }
        } catch (e) {
          controller.error(e);
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (err: unknown) {
    const message = errMsg(err);
    console.error("Error in /api/ask:", message);
    return new Response("Internal Server Error: " + message, { status: 500 });
  }
}