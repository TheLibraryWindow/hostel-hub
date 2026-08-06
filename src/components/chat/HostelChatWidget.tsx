"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { createPortal } from "react-dom";
import { HostelFaceIcon } from "@/components/chat/HostelFaceIcon";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const DEFAULT_GREETING: ChatMessage = {
  id: "greeting",
  role: "assistant",
  content:
    "Any questions about HostelHub? Ask away — I’m the friendly hostel face.",
};

function stubReply(userText: string): string {
  const trimmed = userText.trim();
  if (!trimmed) {
    return "I’m here when you’re ready — ask me anything about the demo.";
  }
  return "Great question! Full AI answers land in the product soon. For now: HostelHub runs the guest stay from booking email → PIN check-in → house, out, and people — all on your brand.";
}

export function HostelChatWidget({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  autoOpen = false,
  greeting = DEFAULT_GREETING.content,
  className,
}: {
  /** Controlled open state (optional). */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Bounce the FAB in when true (e.g. end of walkthrough). */
  autoOpen?: boolean;
  greeting?: string;
  className?: string;
}) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "greeting", role: "assistant", content: greeting },
  ]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [fabEntered, setFabEntered] = useState(!autoOpen);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const open = openProp ?? internalOpen;
  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setInternalOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!autoOpen) return;
    const enter = window.setTimeout(() => setFabEntered(true), 80);
    const pop = window.setTimeout(() => setOpen(true), 420);
    return () => {
      window.clearTimeout(enter);
      window.clearTimeout(pop);
    };
  }, [autoOpen, setOpen]);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 180);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, open]);

  const send = useCallback(
    async (text: string) => {
      const content = text.trim();
      if (!content || sending) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        content,
      };
      setMessages((prev) => [...prev, userMsg]);
      setDraft("");
      setSending(true);

      // Stub — replace with `/api/chat` + LLM in the full product.
      await new Promise((r) => window.setTimeout(r, 450));
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: stubReply(content),
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setSending(false);
    },
    [sending],
  );

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(draft);
  };

  if (!mounted) return null;

  const widget = (
    <div
      className={`hostel-chat${className ? ` ${className}` : ""}${fabEntered ? " is-entered" : ""}${open ? " is-open" : ""}`}
    >
      {open ? (
        <div
          className="hostel-chat__panel"
          role="dialog"
          aria-labelledby={titleId}
        >
          <header className="hostel-chat__header">
            <div className="hostel-chat__avatar" aria-hidden>
              <HostelFaceIcon size={26} />
            </div>
            <div className="hostel-chat__heading">
              <p id={titleId} className="hostel-chat__title">
                HostelHub
              </p>
              <p className="hostel-chat__subtitle">Ask me anything</p>
            </div>
            <button
              type="button"
              className="hostel-chat__close"
              aria-label="Close chat"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </header>
          <div className="hostel-chat__messages" ref={listRef}>
            {messages.map((m) => (
              <div
                key={m.id}
                className={`hostel-chat__bubble hostel-chat__bubble--${m.role}`}
              >
                {m.content}
              </div>
            ))}
            {sending ? (
              <div className="hostel-chat__bubble hostel-chat__bubble--assistant hostel-chat__bubble--typing">
                <span />
                <span />
                <span />
              </div>
            ) : null}
          </div>
          <form className="hostel-chat__composer" onSubmit={onSubmit}>
            <input
              ref={inputRef}
              className="hostel-chat__input"
              type="text"
              name="message"
              autoComplete="off"
              placeholder="Ask a question…"
              value={draft}
              disabled={sending}
              onChange={(e) => setDraft(e.target.value)}
              aria-label="Message"
            />
            <button
              type="submit"
              className="hostel-chat__send"
              disabled={sending || !draft.trim()}
            >
              Send
            </button>
          </form>
        </div>
      ) : null}

      <button
        type="button"
        className="hostel-chat__fab"
        aria-label={open ? "Close HostelHub chat" : "Open HostelHub chat"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <HostelFaceIcon size={30} />
      </button>
    </div>
  );

  return createPortal(widget, document.body);
}
