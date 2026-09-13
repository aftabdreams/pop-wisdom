"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Send } from "lucide-react";

export function ChatInput({
  onSend,
  disabled,
  placeholder = "Ask your mentor…",
}: {
  onSend: (text: string) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const [text, setText] = useState("");

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const t = text.trim();
    if (!t || disabled) return;
    onSend(t);
    setText("");
  }

  return (
    <form
      onSubmit={submit}
      className="flex items-end gap-2 rounded-2xl border border-parchment-100/10 bg-ink-900/90 p-2 backdrop-blur"
    >
      <label className="sr-only" htmlFor="coach-input">
        Message
      </label>
      <textarea
        id="coach-input"
        rows={1}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder={placeholder}
        className="max-h-32 min-h-[44px] flex-1 resize-none bg-transparent px-2 py-2.5 text-sm text-parchment-100 placeholder:text-parchment-100/35 focus:outline-none"
        disabled={disabled}
      />
      <Button
        type="submit"
        size="sm"
        disabled={disabled || !text.trim()}
        aria-label="Send"
        className="shrink-0 !rounded-xl"
      >
        <Send className="h-4 w-4" />
      </Button>
    </form>
  );
}
