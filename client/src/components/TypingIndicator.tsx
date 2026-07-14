interface TypingIndicatorProps {
  username: string;
}

export function TypingIndicator({ username }: TypingIndicatorProps) {
  return (
    <div className="flex items-center gap-2 px-1 py-1 animate-fadeIn">
      <div className="flex items-center gap-1 rounded-chat bg-base-raised px-3.5 py-2.5">
        <span className="h-1.5 w-1.5 animate-typingDot rounded-full bg-ink-faint [animation-delay:-0.32s]" />
        <span className="h-1.5 w-1.5 animate-typingDot rounded-full bg-ink-faint [animation-delay:-0.16s]" />
        <span className="h-1.5 w-1.5 animate-typingDot rounded-full bg-ink-faint" />
      </div>
      <span className="text-xs text-ink-faint">{username} is typing…</span>
    </div>
  );
}
