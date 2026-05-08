import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

// GET /api/conversations — list all conversations with last message
export async function GET() {
  const { data: conversations, error } = await supabaseAdmin
    .from("conversations")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Fetch last message for each conversation
  const withLastMessage = await Promise.all(
    (conversations || []).map(async (conv) => {
      const { data: messages } = await supabaseAdmin
        .from("messages")
        .select("content, role, created_at")
        .eq("conversation_id", conv.id)
        .order("created_at", { ascending: false })
        .limit(1);

      return {
        ...conv,
        lastMessage: messages?.[0] || null,
      };
    })
  );

  return NextResponse.json(withLastMessage);
}
