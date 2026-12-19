import { z } from "zod";

import { supabase } from "@/integrations/supabase/client";
import { assistantEventSchema } from "@/lib/assistant-context";
import { todayISO } from "@/lib/crm";

const FALLBACK = "The assistant could not answer just now. Try again.";
const failureSchema = z.object({ error: z.string() });

function handleLine(line: string, onText: (text: string) => void): void {
  if (line.trim() === "") return;
  const event = assistantEventSchema.parse(JSON.parse(line));
  if (event.type === "delta") onText(event.text);
  if (event.type === "error") throw new Error(event.message);
}

/** Sends a question to the studio assistant and reports the reply as it is written. */
export async function askAssistant(
  message: string,
  onText: (text: string) => void,
  signal: AbortSignal,
): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Please sign in again to use the assistant.");

  const response = await fetch("/api/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ message, today: todayISO() }),
    signal,
  });
  if (!response.ok || !response.body) {
    const failure = failureSchema.safeParse(await response.json().catch(() => null));
    throw new Error(failure.success ? failure.data.error : FALLBACK);
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) handleLine(line, onText);
  }
  handleLine(buffer, onText);
}

/** Keeps the part of a reply the visitor stopped midway. */
export async function savePartialReply(content: string): Promise<void> {
  const { error } = await supabase
    .from("assistant_messages")
    .insert({ role: "assistant", content });
  if (error) throw new Error(error.message);
}

export async function clearAssistantChat(userId: string): Promise<void> {
  const { error } = await supabase.from("assistant_messages").delete().eq("user_id", userId);
  if (error) throw new Error(error.message);
}
