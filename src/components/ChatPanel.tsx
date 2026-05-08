"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Conversation, Message } from "@/lib/types";
import { supabaseClient } from "@/lib/supabase";

interface ChatPanelProps {
  conversation: Conversation;
  onModeChange: (conv: Conversation) => void;
}

function formatMessageTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ChatPanel({ conversation, onModeChange }: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/conversations/${conversation.id}/messages`);
    const data = await res.json();
    setMessages(data);
    setLoading(false);
  }, [conversation.id]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Real-time subscription for new messages
  useEffect(() => {
    const channel = supabaseClient
      .channel(`messages:${conversation.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversation.id}`,
        },
        (payload) => {
          const newMsg = payload.new as Message;
          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
          });
        }
      )
      .subscribe();

    return () => {
      supabaseClient.removeChannel(channel);
    };
  }, [conversation.id]);

  const toggleMode = async () => {
    const newMode = conversation.mode === "agent" ? "human" : "agent";
    const res = await fetch(`/api/conversations/${conversation.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: newMode }),
    });
    const updated = await res.json();
    onModeChange({ ...conversation, mode: updated.mode });
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending) return;

    setSending(true);
    const text = input;
    setInput("");

    // Optimistic update
    const optimisticMsg: Message = {
      id: `temp-${Date.now()}`,
      conversation_id: conversation.id,
      role: "assistant",
      content: text,
      whatsapp_msg_id: null,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticMsg]);

    try {
      await fetch(`/api/conversations/${conversation.id}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
    } catch (err) {
      console.error("Failed to send:", err);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Chat header */}
      <div
        className="px-4 py-2.5 flex items-center justify-between shrink-0"
        style={{ background: "#f0f2f5", borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{ background: "#dfe5e7" }}
          >
            <svg viewBox="0 0 212 212" width="36" height="36">
              <path fill="#DFE5E7" d="M106.251.5C164.653.5 212 47.846 212 106.25S164.653 212 106.25 212C47.846 212 .5 164.654.5 106.25S47.846.5 106.251.5z" />
              <path fill="#FFF" d="M173.561 171.615a62.767 62.767 0 0 0-2.065-2.955 67.7 67.7 0 0 0-2.608-3.299 70.112 70.112 0 0 0-3.184-3.527 71.097 71.097 0 0 0-5.924-5.47 72.458 72.458 0 0 0-10.204-7.026 75.2 75.2 0 0 0-5.98-3.055c-.062-.028-.118-.059-.18-.087-9.792-4.44-22.106-7.529-37.416-7.529s-27.624 3.089-37.416 7.529c-.338.153-.653.318-.985.474a75.37 75.37 0 0 0-6.229 3.298 72.589 72.589 0 0 0-9.15 6.395 71.243 71.243 0 0 0-5.924 5.47 70.064 70.064 0 0 0-3.184 3.527 67.142 67.142 0 0 0-2.609 3.299 63.292 63.292 0 0 0-2.065 2.955 56.33 56.33 0 0 0-1.447 2.324c-.033.056-.073.119-.104.174a47.92 47.92 0 0 0-1.07 1.926c-.559 1.068-.818 1.678-.818 1.678v.398c18.285 17.927 43.322 28.985 70.945 28.985 27.623 0 52.661-11.058 70.945-28.985v-.398s-.26-.61-.818-1.678a49.724 49.724 0 0 0-1.07-1.926c-.031-.055-.071-.118-.104-.174a56.118 56.118 0 0 0-1.447-2.324zM106.002 125.5c2.645 0 5.212-.253 7.68-.737a38.272 38.272 0 0 0 3.624-.896 37.124 37.124 0 0 0 5.12-1.958 36.307 36.307 0 0 0 6.15-3.67 35.923 35.923 0 0 0 9.489-10.48 36.558 36.558 0 0 0 2.422-4.84 37.051 37.051 0 0 0 1.716-5.25c.299-1.208.542-2.443.725-3.701.275-1.887.417-3.827.417-5.811s-.142-3.925-.417-5.811a38.734 38.734 0 0 0-1.215-5.494 36.68 36.68 0 0 0-3.648-8.298 35.923 35.923 0 0 0-9.489-10.48 36.347 36.347 0 0 0-6.15-3.67 37.124 37.124 0 0 0-5.12-1.958 37.67 37.67 0 0 0-3.624-.896 39.875 39.875 0 0 0-7.68-.737c-21.162 0-37.345 16.183-37.345 37.345 0 21.159 16.183 37.342 37.345 37.342z" />
            </svg>
          </div>
          <div>
            <p className="font-medium text-[15px]">{conversation.name || conversation.phone}</p>
            <p className="text-xs" style={{ color: "var(--muted)" }}>{conversation.phone}</p>
          </div>
        </div>

        {/* Mode toggle */}
        <button
          onClick={toggleMode}
          className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-colors"
          style={{
            background: conversation.mode === "agent" ? "#dcfce7" : "#fef3c7",
            color: conversation.mode === "agent" ? "#166534" : "#92400e",
          }}
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{
              background: conversation.mode === "agent" ? "var(--primary)" : "#f59e0b",
            }}
          />
          {conversation.mode === "agent" ? "Agent Mode" : "Human Mode"}
        </button>
      </div>

      {/* Messages area */}
      <div
        className="flex-1 overflow-y-auto px-16 py-4"
        style={{
          background: "var(--chat-bg)",
          backgroundImage:
            'url("data:image/svg+xml,%3Csvg width=\'100\' height=\'100\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cdefs%3E%3Cpattern id=\'a\' patternUnits=\'userSpaceOnUse\' width=\'40\' height=\'40\'%3E%3Cpath d=\'M0 20h40M20 0v40\' fill=\'none\' stroke=\'%23d4cfc4\' stroke-width=\'.3\' opacity=\'.3\'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width=\'100\' height=\'100\' fill=\'url(%23a)\'/%3E%3C/svg%3E")',
        }}
      >
        {loading ? (
          <div className="text-center py-10" style={{ color: "var(--muted)" }}>
            Loading messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-10" style={{ color: "var(--muted)" }}>
            No messages in this conversation yet.
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex mb-1 ${msg.role === "assistant" ? "justify-end" : "justify-start"}`}
            >
              <div
                className="max-w-[65%] rounded-lg px-3 py-1.5 shadow-sm relative"
                style={{
                  background: msg.role === "assistant" ? "var(--bubble-assistant)" : "var(--bubble-user)",
                }}
              >
                {msg.role === "assistant" && (
                  <span className="text-[11px] font-semibold block mb-0.5" style={{ color: "var(--primary)" }}>
                    AI
                  </span>
                )}
                <p className="text-[14.2px] leading-[19px] whitespace-pre-wrap break-words">
                  {msg.content}
                </p>
                <span
                  className="text-[11px] float-right mt-1 ml-3"
                  style={{ color: "var(--muted)" }}
                >
                  {formatMessageTime(msg.created_at)}
                </span>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message input */}
      <form
        onSubmit={sendMessage}
        className="px-4 py-2.5 flex items-center gap-2 shrink-0"
        style={{ background: "#f0f2f5" }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            conversation.mode === "human"
              ? "Type a reply as human..."
              : "Type a message (manual override)..."
          }
          className="flex-1 rounded-lg px-4 py-2.5 text-sm outline-none border-none"
          style={{ background: "white" }}
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          className="w-10 h-10 rounded-full flex items-center justify-center transition-colors disabled:opacity-40"
          style={{ background: "var(--primary)", color: "white" }}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <path d="M1.101 21.757 23.8 12.028 1.101 2.3l.011 7.912 13.623 1.816-13.623 1.817-.011 7.912z" />
          </svg>
        </button>
      </form>
    </div>
  );
}
