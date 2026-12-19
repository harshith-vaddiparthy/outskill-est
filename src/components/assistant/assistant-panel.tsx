import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { PanelRightIcon } from "lucide-react";

import { AssistantChat } from "@/components/assistant/assistant-chat";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";

const STORAGE_KEY = "assistant-panel";
const DESKTOP = "(min-width: 1024px)";

function subscribeToDesktop(onChange: () => void) {
  const query = window.matchMedia(DESKTOP);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const isDesktopNow = () => window.matchMedia(DESKTOP).matches;

function readStoredOpen(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "closed";
  } catch {
    return true;
  }
}

type PanelState = { isDesktop: boolean; open: boolean; setOpen: (open: boolean) => void };
const PanelContext = createContext<PanelState | null>(null);

function usePanel(): PanelState {
  const state = useContext(PanelContext);
  if (!state) throw new Error("The assistant panel needs AssistantPanelProvider.");
  return state;
}

/** On wide screens the panel sits beside the page and remembers if it was closed; on small ones it slides over. */
export function AssistantPanelProvider({ children }: { children: ReactNode }) {
  const isDesktop = useSyncExternalStore(subscribeToDesktop, isDesktopNow, () => false);
  const [dockedOpen, setDockedOpen] = useState(readStoredOpen);
  const [sheetOpen, setSheetOpen] = useState(false);

  const setOpen = useCallback(
    (open: boolean) => {
      if (!isDesktop) {
        setSheetOpen(open);
        return;
      }
      setDockedOpen(open);
      try {
        window.localStorage.setItem(STORAGE_KEY, open ? "open" : "closed");
      } catch {
        // Private browsing can block storage; the choice still applies for this visit.
      }
    },
    [isDesktop],
  );
  const state = useMemo(
    () => ({ isDesktop, open: isDesktop ? dockedOpen : sheetOpen, setOpen }),
    [isDesktop, dockedOpen, sheetOpen, setOpen],
  );
  return <PanelContext.Provider value={state}>{children}</PanelContext.Provider>;
}

export function AssistantTrigger() {
  const { open, setOpen } = usePanel();
  return (
    <Button
      variant="ghost"
      size="sm"
      className="h-8 gap-1.5 px-2"
      aria-expanded={open}
      onClick={() => setOpen(!open)}
    >
      <PanelRightIcon className="size-4" />
      <span>Assistant</span>
    </Button>
  );
}

export function AssistantPanel() {
  const { isDesktop, open, setOpen } = usePanel();
  const close = () => setOpen(false);

  if (isDesktop) {
    if (!open) return null;
    return (
      <aside
        aria-label="Studio assistant"
        className="sticky top-0 flex h-svh w-80 shrink-0 flex-col text-sidebar-foreground xl:w-96"
      >
        <AssistantChat onClose={close} />
      </aside>
    );
  }
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 bg-sidebar p-0 text-sidebar-foreground sm:max-w-md [&>button]:hidden"
      >
        <SheetTitle className="sr-only">Studio assistant</SheetTitle>
        <SheetDescription className="sr-only">
          Ask about your clients, deals, projects and invoices.
        </SheetDescription>
        <AssistantChat onClose={close} />
      </SheetContent>
    </Sheet>
  );
}
