import { useCallback, useEffect, useRef, useState } from "react";
import { MicIcon, MicOffIcon, PhoneOffIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useLiveVoice, type LiveEvent } from "@/hooks/use-live-voice";
import { todayISO } from "@/lib/crm";
import { cn } from "@/lib/utils";

type Caption = { speaker: "you" | "assistant"; text: string };
type OrbState = "idle" | "connecting" | "listening" | "thinking" | "speaking";

const CAPTION_LENGTH = 220;
// How loud the assistant's voice must be before the orb counts as speaking.
const SPEAKING_LEVEL = 0.06;

const STATUS_TEXT: Record<OrbState, string> = {
  idle: "Tap the orb to talk",
  connecting: "Connecting…",
  listening: "Listening…",
  thinking: "Checking your records…",
  speaking: "Speaking…",
};

async function startPayload(): Promise<Record<string, unknown>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Please sign in again to use the assistant.");
  return { token, today: todayISO() };
}

function addToCaption(previous: Caption | null, speaker: Caption["speaker"], piece: string) {
  const text = previous?.speaker === speaker ? previous.text + piece : piece.trimStart();
  return { speaker, text: text.length > CAPTION_LENGTH ? text.slice(-CAPTION_LENGTH) : text };
}

/** The spoken side of the assistant: an orb that pulses with its voice, and the call controls. */
export function AssistantVoice() {
  const [caption, setCaption] = useState<Caption | null>(null);
  const [thinking, setThinking] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const orbRef = useRef<HTMLButtonElement>(null);

  const onEvent = useCallback((event: LiveEvent) => {
    const piece = event["delta"];
    if (event.type === "session.input_transcript.delta" && typeof piece === "string") {
      setCaption((previous) => addToCaption(previous, "you", piece));
    } else if (event.type === "session.output_transcript.delta" && typeof piece === "string") {
      setThinking(false);
      setCaption((previous) => addToCaption(previous, "assistant", piece));
    } else if (event.type === "app.delegation.pending") {
      setThinking(true);
    } else if (event.type === "app.delegation.completed" || event.type === "app.closed") {
      setThinking(false);
    }
  }, []);

  const voice = useLiveVoice({ onEvent, startPayload });
  const { status, audioRef } = voice;
  const canStart = status === "idle" || status === "closed";

  // The orb follows the loudness of the assistant's voice, without re-rendering on every frame.
  useEffect(() => {
    const orb = orbRef.current;
    const stream = audioRef.current?.srcObject;
    if (status !== "connected" || !orb || !(stream instanceof MediaStream)) return;

    const context = new AudioContext();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    void context.resume().catch(() => {
      // The orb stays calm if the browser refuses; the voice itself still plays.
    });

    const samples = new Uint8Array(analyser.fftSize);
    let level = 0;
    let loud = false;
    let frame = requestAnimationFrame(function measure() {
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (const sample of samples) sum += ((sample - 128) / 128) ** 2;
      const volume = Math.min(1, Math.sqrt(sum / samples.length) * 4);
      // Rises at once and fades slowly, so the orb does not flicker between words.
      level = Math.max(volume, level * 0.9);
      orb.style.setProperty("--voice-level", level.toFixed(3));
      if (level > SPEAKING_LEVEL !== loud) {
        loud = !loud;
        setSpeaking(loud);
      }
      frame = requestAnimationFrame(measure);
    });

    return () => {
      cancelAnimationFrame(frame);
      source.disconnect();
      void context.close().catch(() => {
        // Already closed.
      });
      orb.style.removeProperty("--voice-level");
      setSpeaking(false);
    };
  }, [status, audioRef]);

  let orbState: OrbState = "idle";
  if (status === "connecting") orbState = "connecting";
  else if (status === "connected")
    orbState = speaking ? "speaking" : thinking ? "thinking" : "listening";

  let statusText = STATUS_TEXT[orbState];
  if (status === "stopping") statusText = "Ending the call…";
  else if (status === "connected" && voice.muted && !speaking)
    statusText = "Your microphone is muted";

  function start() {
    setCaption(null);
    setThinking(false);
    voice.start();
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 overflow-y-auto px-4 py-6 text-center">
      {/* Stays mounted for the whole call; the voice plays through it. */}
      <audio ref={audioRef} className="sr-only" />

      <button
        ref={orbRef}
        type="button"
        className="voice-orb"
        data-state={orbState}
        aria-label="Start talking to the assistant"
        disabled={!canStart}
        onClick={start}
      >
        <span className="voice-orb-glow" />
        <span className="voice-orb-ring voice-orb-ring-outer" />
        <span className="voice-orb-ring voice-orb-ring-inner" />
        <span className="voice-orb-core" />
      </button>

      <div className="flex min-h-24 w-full flex-col items-center gap-2">
        <p role="status" className="text-sm font-medium">
          {statusText}
        </p>
        {canStart && voice.error === null && (
          <p className="max-w-64 text-sm text-muted-foreground">
            Ask out loud where your studio stands: clients, deals, projects or invoices.
          </p>
        )}
        {!canStart && caption !== null && (
          <p
            className={cn(
              "line-clamp-4 max-w-72 text-sm",
              caption.speaker === "you" ? "text-muted-foreground" : "text-foreground",
            )}
          >
            {caption.speaker === "you" ? "You: " : ""}
            {caption.text}
          </p>
        )}
        {voice.error !== null && (
          <p role="alert" className="max-w-72 text-sm text-destructive">
            {voice.error}
          </p>
        )}
      </div>

      <div className="flex h-9 items-center gap-2">
        {voice.playbackBlocked && (
          <Button size="sm" onClick={voice.resumePlayback}>
            Play voice
          </Button>
        )}
        {!canStart && (
          <>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 bg-background"
              aria-pressed={voice.muted}
              disabled={status !== "connected"}
              onClick={() => voice.setMuted(!voice.muted)}
            >
              {voice.muted ? <MicOffIcon className="size-4" /> : <MicIcon className="size-4" />}
              {voice.muted ? "Unmute" : "Mute"}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              className="gap-1.5"
              disabled={status === "stopping"}
              onClick={voice.stop}
            >
              <PhoneOffIcon className="size-4" />
              End
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
