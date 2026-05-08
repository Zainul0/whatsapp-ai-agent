"use client";

import { Conversation } from "@/lib/types";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (conv: Conversation) => void;
}

function formatTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days === 0) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } else if (days === 1) {
    return "Yesterday";
  } else if (days < 7) {
    return date.toLocaleDateString([], { weekday: "short" });
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

export default function Sidebar({ conversations, activeId, onSelect }: SidebarProps) {
  return (
    <div className="w-[380px] min-w-[380px] border-r flex flex-col h-full" style={{ borderColor: "var(--border)", background: "var(--sidebar-bg)" }}>
      {/* Header */}
      <div className="px-4 py-3 flex items-center justify-between" style={{ background: "#f0f2f5" }}>
        <h1 className="text-lg font-semibold" style={{ color: "var(--foreground)" }}>
          WhatsApp Agent
        </h1>
        <span className="text-xs px-2 py-1 rounded-full" style={{ background: "var(--primary)", color: "white" }}>
          {conversations.length} chats
        </span>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto">
        {conversations.length === 0 && (
          <div className="p-6 text-center" style={{ color: "var(--muted)" }}>
            No conversations yet. Send a WhatsApp message to get started.
          </div>
        )}
        {conversations.map((conv) => (
          <div
            key={conv.id}
            onClick={() => onSelect(conv)}
            className="flex items-center px-3 py-3 cursor-pointer hover:bg-gray-100 transition-colors"
            style={{
              background: activeId === conv.id ? "#f0f2f5" : "transparent",
              borderBottom: "1px solid var(--border)",
            }}
          >
            {/* Avatar */}
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold text-lg shrink-0"
              style={{ background: "#dfe5e7", color: "#ffffff" }}
            >
              <svg viewBox="0 0 212 212" width="42" height="42">
                <path fill="#DFE5E7" d="M106.251.5C164.653.5 212 47.846 212 106.25S164.653 212 106.25 212C47.846 212 .5 164.654.5 106.25S47.846.5 106.251.5z" />
                <path fill="#FFF" d="M173.561 171.615a62.767 62.767 0 0 0-2.065-2.955 67.7 67.7 0 0 0-2.608-3.299 70.112 70.112 0 0 0-3.184-3.527 71.097 71.097 0 0 0-5.924-5.47 72.458 72.458 0 0 0-10.204-7.026 75.2 75.2 0 0 0-5.98-3.055c-.062-.028-.118-.059-.18-.087-9.792-4.44-22.106-7.529-37.416-7.529s-27.624 3.089-37.416 7.529c-.338.153-.653.318-.985.474a75.37 75.37 0 0 0-6.229 3.298 72.589 72.589 0 0 0-9.15 6.395 71.243 71.243 0 0 0-5.924 5.47 70.064 70.064 0 0 0-3.184 3.527 67.142 67.142 0 0 0-2.609 3.299 63.292 63.292 0 0 0-2.065 2.955 56.33 56.33 0 0 0-1.447 2.324c-.033.056-.073.119-.104.174a47.92 47.92 0 0 0-1.07 1.926c-.559 1.068-.818 1.678-.818 1.678v.398c18.285 17.927 43.322 28.985 70.945 28.985 27.623 0 52.661-11.058 70.945-28.985v-.398s-.26-.61-.818-1.678a49.724 49.724 0 0 0-1.07-1.926c-.031-.055-.071-.118-.104-.174a56.118 56.118 0 0 0-1.447-2.324zM106.002 125.5c2.645 0 5.212-.253 7.68-.737a38.272 38.272 0 0 0 3.624-.896 37.124 37.124 0 0 0 5.12-1.958 36.307 36.307 0 0 0 6.15-3.67 35.923 35.923 0 0 0 9.489-10.48 36.558 36.558 0 0 0 2.422-4.84 37.051 37.051 0 0 0 1.716-5.25c.299-1.208.542-2.443.725-3.701.275-1.887.417-3.827.417-5.811s-.142-3.925-.417-5.811a38.734 38.734 0 0 0-1.215-5.494 36.68 36.68 0 0 0-3.648-8.298 35.923 35.923 0 0 0-9.489-10.48 36.347 36.347 0 0 0-6.15-3.67 37.124 37.124 0 0 0-5.12-1.958 37.67 37.67 0 0 0-3.624-.896 39.875 39.875 0 0 0-7.68-.737c-21.162 0-37.345 16.183-37.345 37.345 0 21.159 16.183 37.342 37.345 37.342z" />
              </svg>
            </div>

            {/* Content */}
            <div className="ml-3 flex-1 min-w-0">
              <div className="flex justify-between items-baseline">
                <span className="font-medium truncate text-[15px]">
                  {conv.name || conv.phone}
                </span>
                <span className="text-xs ml-2 shrink-0" style={{ color: "var(--muted)" }}>
                  {conv.lastMessage ? formatTime(conv.lastMessage.created_at) : ""}
                </span>
              </div>
              <div className="flex items-center gap-1 mt-0.5">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    background: conv.mode === "agent" ? "var(--primary)" : "#f59e0b",
                  }}
                />
                <span className="text-sm truncate" style={{ color: "var(--muted)" }}>
                  {conv.lastMessage
                    ? `${conv.lastMessage.role === "assistant" ? "Bot: " : ""}${conv.lastMessage.content}`
                    : "No messages yet"}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
