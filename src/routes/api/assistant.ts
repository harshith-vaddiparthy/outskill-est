import { createFileRoute } from "@tanstack/react-router";
import {
  GatewayError,
  PaymentRequiredError,
  RateLimitError,
  streamResponse,
} from "@lovable.dev/ai-gateway";

import {
  ASSISTANT_INSTRUCTIONS,
  HISTORY_LIMIT,
  assistantRequestSchema,
  buildStudioContext,
  type AssistantEvent,
} from "@/lib/assistant-context";
import {
  loadAssistantHistory,
  loadStudioSnapshot,
  saveAssistantMessage,
  studioClientFromRequest,
} from "@/lib/assistant.server";

const NO_STORE = { "Cache-Control": "no-store" };

function failure(status: number, message: string): Response {
  return Response.json({ error: message }, { status, headers: NO_STORE });
}

function explain(error: unknown): { status: number; message: string } {
  if (error instanceof PaymentRequiredError) {
    return {
      status: 402,
      message: "The assistant is out of AI credits. Add credits to keep chatting.",
    };
  }
  if (error instanceof RateLimitError) {
    return { status: 429, message: "The assistant is busy right now. Try again in a moment." };
  }
  if (error instanceof GatewayError) {
    console.error("assistant gateway error", error.code, error.httpStatus, error.ids);
  } else {
    console.error("assistant error", error);
  }
  return { status: 500, message: "The assistant could not answer just now. Try again." };
}

// The studio assistant: answers the signed-in studio's questions from its own records and
// saves both sides of the chat. The reply is sent as one JSON event per line.
export const Route = createFileRoute("/api/assistant")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const client = await studioClientFromRequest(request);
        if (!client) return failure(401, "Please sign in again to use the assistant.");

        const parsed = assistantRequestSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return failure(400, "That message could not be read. Try again.");
        const { message, today } = parsed.data;

        try {
          await saveAssistantMessage(client, "user", message);
          const [snapshot, history] = await Promise.all([
            loadStudioSnapshot(client, today),
            loadAssistantHistory(client, HISTORY_LIMIT),
          ]);
          const stream = await streamResponse({
            model: "openai/gpt-6-astra",
            instructions: `${ASSISTANT_INSTRUCTIONS}\n\n# Studio records\n\n${buildStudioContext(snapshot)}`,
            input: history,
          });

          const encoder = new TextEncoder();
          let open = true;
          const body = new ReadableStream<Uint8Array>({
            async start(controller) {
              const send = (event: AssistantEvent) => {
                if (open) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
              };
              let reply = "";
              try {
                for await (const event of stream) {
                  if (!open) return;
                  if (event.type === "response.output_text.delta") {
                    reply += event.delta;
                    send({ type: "delta", text: event.delta });
                  }
                }
                if (reply.trim() === "") throw new Error("The model returned no text");
                await saveAssistantMessage(client, "assistant", reply);
                send({ type: "done" });
              } catch (error) {
                send({ type: "error", message: explain(error).message });
              }
              if (open) controller.close();
            },
            // The visitor pressed Stop or left; the browser keeps what it already received.
            cancel() {
              open = false;
            },
          });
          return new Response(body, {
            headers: { ...NO_STORE, "Content-Type": "application/x-ndjson; charset=utf-8" },
          });
        } catch (error) {
          const { status, message } = explain(error);
          return failure(status, message);
        }
      },
    },
  },
});
