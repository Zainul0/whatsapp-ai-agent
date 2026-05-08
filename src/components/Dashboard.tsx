"use client";

import { useState, useEffect, useCallback } from "react";
import { Conversation } from "@/lib/types";
import { supabaseClient } from "@/lib/supabase";
import Sidebar from "./Sidebar";
import ChatPanel from "./ChatPanel";

export default function Dashboard() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch("/api/conversations");
      const data = await res.json();
      setConversations(Array.isArray(data) ? data : []);
    } catch {
      setConversations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Real-time subscription for conversation updates
  useEffect(() => {
    const channel = supabaseClient
      .channel("conversations")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "conversations" },
        () => {
          fetchConversations();
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        () => {
          fetchConversations();
        }
      )
      .subscribe();

    return () => {
      supabaseClient.removeChannel(channel);
    };
  }, [fetchConversations]);

  const handleModeChange = (updated: Conversation) => {
    setActiveConv(updated);
    setConversations((prev) =>
      prev.map((c) => (c.id === updated.id ? { ...c, mode: updated.mode } : c))
    );
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center" style={{ color: "var(--muted)" }}>
        Loading...
      </div>
    );
  }

  return (
    <div className="h-screen flex overflow-hidden" style={{ background: "var(--background)" }}>
      <Sidebar
        conversations={conversations}
        activeId={activeConv?.id || null}
        onSelect={setActiveConv}
      />

      {activeConv ? (
        <ChatPanel
          key={activeConv.id}
          conversation={activeConv}
          onModeChange={handleModeChange}
        />
      ) : (
        <div className="flex-1 flex items-center justify-center" style={{ background: "#f0f2f5" }}>
          <div className="text-center">
            <div className="mb-4">
              <svg viewBox="0 0 303 172" width="250" className="mx-auto opacity-30">
                <path
                  fill="#DAF7C3"
                  d="M229.565 160.229c32.647-12.996 50.473-41.477 50.473-76.317C280.038 37.553 231.886 0 172.236 0c-59.652 0-107.804 37.553-107.804 83.912 0 46.358 48.152 83.912 107.804 83.912 9.348 0 18.417-.924 27.05-2.665l30.279 15.07z"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-light mb-2" style={{ color: "#41525d" }}>
              WhatsApp Agent Dashboard
            </h2>
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              Select a conversation to view messages
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
