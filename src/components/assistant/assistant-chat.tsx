import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AudioLinesIcon, MessageSquareIcon, RotateCcwIcon, XIcon } from "lucide-react";
import { toast } from "sonner";

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { AssistantMark } from "@/components/assistant/assistant-mark";
import { AssistantVoice } from "@/components/assistant/assistant-voice";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { askAssistant, clearAssistantChat, savePartialReply } from "@/lib/assistant-client";
import { assistantMessagesQuery, profileQuery } from "@/lib/crm-queries";

const SUGGESTIONS = [
  "Where does my studio stand right now?",
  "Which invoices are overdue?",
  "Which deals should I follow up on?",
  "Which projects are due soon?",
];

const USER_BUBBLE =
  "group-[.is-user]:bg-primary group-[.is-user]:px-3 group-[.is-user]:py-2 group-[.is-user]:text-primary-foreground";

const MODE_BUTTON =
  "h-7 gap-1.5 text-muted-foreground hover:bg-transparent hover:text-foreground data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-sm";

type Status = "ready" | "submitted" | "streaming";
type Mode = "voice" | "chat";

export function AssistantChat({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const history = useQuery(assistantMessagesQuery);
  const profile = useQuery(profileQuery);

  // Every visit opens on voice; chat is one tap away.
  const [mode, setMode] = useState<Mode>("voice");
  const [status, setStatus] = useState<Status>("ready");
  const [question, setQuestion] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const composerRef = useRef<HTMLDivElement>(null);

  const busy = status !== "ready";
  const saved = history.data ?? [];
  const empty = history.isSuccess && saved.length === 0 && question === null;

  // Typing can start right away: when the panel opens and again after each reply.
  useEffect(() => {
    if (status === "ready" && !confirmClear)
      composerRef.current?.querySelector("textarea")?.focus();
  }, [status, confirmClear, mode]);

  async function send(text: string) {
    const message = text.trim();
    if (message === "" || busy) return;
    const abort = new AbortController();
    abortRef.current = abort;
    let received = "";
    setFailure(null);
    setQuestion(message);
    setReply("");
    setStatus("submitted");
    try {
      await askAssistant(
        message,
        (chunk) => {
          received += chunk;
          setReply(received);
          setStatus("streaming");
        },
        abort.signal,
      );
    } catch (error) {
      if (!abort.signal.aborted) {
        setFailure(error instanceof Error ? error.message : "Something went wrong. Try again.");
      } else if (received.trim() !== "") {
        await savePartialReply(received).catch(() => {
          toast.error("The stopped answer could not be saved.");
        });
      }
    }
    // Both sides of the exchange are saved by now, so the saved chat replaces the live copy.
    await queryClient.invalidateQueries({ queryKey: assistantMessagesQuery.queryKey });
    setQuestion(null);
    setReply("");
    setStatus("ready");
  }

  const clear = useMutation({
    mutationFn: clearAssistantChat,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: assistantMessagesQuery.queryKey });
      setFailure(null);
      setConfirmClear(false);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-12 shrink-0 items-center gap-2 px-3 lg:mt-2">
        <AssistantMark className="size-7" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold">Studio Assistant</h2>
        </div>
        {mode === "chat" && (
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Start over"
            title="Start over"
            disabled={busy || saved.length === 0}
            onClick={() => setConfirmClear(true)}
          >
            <RotateCcwIcon className="size-4" />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label="Close assistant"
          onClick={onClose}
        >
          <XIcon className="size-4" />
        </Button>
      </header>

      <div className="shrink-0 px-3 pt-1 pb-2">
        <ToggleGroup
          type="single"
          value={mode}
          aria-label="How to talk to the assistant"
          className="grid w-full grid-cols-2 gap-1 rounded-lg border bg-muted p-1"
          onValueChange={(value) => {
            // Pressing the chosen side again leaves it chosen.
            if (value === "voice" || value === "chat") setMode(value);
          }}
        >
          <ToggleGroupItem value="voice" className={MODE_BUTTON} disabled={busy}>
            <AudioLinesIcon />
            Voice
          </ToggleGroupItem>
          <ToggleGroupItem value="chat" className={MODE_BUTTON}>
            <MessageSquareIcon />
            Chat
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      {mode === "voice" && <AssistantVoice />}

      {mode === "chat" && (
        <>
          <Conversation className="min-h-0">
            <ConversationContent className="gap-5 px-3 py-4">
              {history.isPending && <Shimmer className="text-sm">Opening your chat…</Shimmer>}
              {history.isError && (
                <p className="text-sm text-destructive">Your saved chat could not be loaded.</p>
              )}
              {empty && (
                <div className="flex flex-col gap-4 pt-6">
                  <div className="flex flex-col gap-1">
                    <p className="text-base font-semibold">Ask about your studio</p>
                    <p className="text-sm text-muted-foreground">
                      I can read your clients, leads and deals, projects and invoices, and tell you
                      where things stand.
                    </p>
                  </div>
                  <ul className="flex flex-col gap-2">
                    {SUGGESTIONS.map((suggestion) => (
                      <li key={suggestion}>
                        <Button
                          variant="outline"
                          className="h-auto w-full justify-start whitespace-normal bg-background px-3 py-2 text-left font-normal"
                          onClick={() => void send(suggestion)}
                        >
                          {suggestion}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {saved.map((message) => (
                <Message
                  key={message.id}
                  from={message.role === "assistant" ? "assistant" : "user"}
                >
                  <MessageContent className={USER_BUBBLE}>
                    {message.role === "assistant" ? (
                      <MessageResponse>{message.content}</MessageResponse>
                    ) : (
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    )}
                  </MessageContent>
                </Message>
              ))}
              {question !== null && (
                <Message from="user">
                  <MessageContent className={USER_BUBBLE}>
                    <p className="whitespace-pre-wrap">{question}</p>
                  </MessageContent>
                </Message>
              )}
              {status === "submitted" && (
                <Shimmer className="text-sm">Looking at your studio…</Shimmer>
              )}
              {reply !== "" && (
                <Message from="assistant">
                  <MessageContent>
                    <MessageResponse isAnimating={status === "streaming"}>{reply}</MessageResponse>
                  </MessageContent>
                </Message>
              )}
              {failure !== null && (
                <p role="alert" className="text-sm text-destructive">
                  {failure}
                </p>
              )}
            </ConversationContent>
            <ConversationScrollButton />
          </Conversation>

          <div ref={composerRef} className="shrink-0 p-3 pt-1">
            <PromptInput onSubmit={(message) => void send(message.text)} className="bg-background">
              <PromptInputTextarea
                aria-label="Message the assistant"
                placeholder={`Ask about ${profile.data?.studioName ?? "your studio"}…`}
                className="min-h-14"
              />
              <PromptInputFooter className="justify-end">
                <PromptInputSubmit
                  status={status}
                  disabled={history.isPending}
                  onStop={() => abortRef.current?.abort()}
                />
              </PromptInputFooter>
            </PromptInput>
          </div>
        </>
      )}

      <AlertDialog open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Start a fresh chat?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the saved chat with the assistant. Your clients, deals, projects and
              invoices are not touched.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={clear.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={clear.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (profile.data) clear.mutate(profile.data.userId);
              }}
            >
              Start over
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
