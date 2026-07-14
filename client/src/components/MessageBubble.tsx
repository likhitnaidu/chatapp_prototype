import type { Message } from "../types";
import { formatClock } from "../utils/time";

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  showSenderName: boolean;
  showTimestamp: boolean;
  isLastInGroup: boolean;
}

export function MessageBubble({
  message,
  isOwn,
  showSenderName,
  showTimestamp,
  isLastInGroup,
}: MessageBubbleProps) {
  return (
    <div className={`flex flex-col ${isOwn ? "items-end" : "items-start"} animate-fadeIn`}>
      {showSenderName && !isOwn && (
        <span className="mb-1 ml-1 text-xs font-medium text-ink-muted">
          {message.sender_username}
        </span>
      )}
      <div
        className={`max-w-[70%] whitespace-pre-wrap break-words rounded-chat px-4 py-2.5 text-[14px] leading-relaxed ${
          isOwn ? "bg-accent text-white" : "bg-base-raised text-ink"
        } ${isLastInGroup ? "" : "mb-0.5"}`}
      >
        {message.body}
      </div>
      {showTimestamp && (
        <div className="mt-1 flex items-center gap-1.5 px-1">
          <span className="font-mono text-[10.5px] text-ink-faint">
            {formatClock(message.created_at)}
          </span>
          {isOwn && <ReceiptIcon status={message.status} />}
        </div>
      )}
    </div>
  );
}

function ReceiptIcon({ status }: { status: Message["status"] }) {
  if (status === "read") {
    return <span className="text-[10.5px] text-accent">Read</span>;
  }
  if (status === "delivered") {
    return <span className="text-[10.5px] text-ink-faint">Delivered</span>;
  }
  return <span className="text-[10.5px] text-ink-faint">Sent</span>;
}
