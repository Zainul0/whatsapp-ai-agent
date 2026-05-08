import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { sendWhatsAppMessage } from "@/lib/whatsapp";
import { getAIResponse } from "@/lib/openrouter";

// GET — Meta webhook verification
export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new NextResponse(challenge, { status: 200 });
  }

  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

// POST — Receive incoming WhatsApp messages
export async function POST(req: NextRequest) {
  const body = await req.json();

  // Always return 200 quickly to Meta
  if (body.object !== "whatsapp_business_account") {
    return NextResponse.json({ status: "ignored" }, { status: 200 });
  }

  const entry = body.entry?.[0];
  const changes = entry?.changes?.[0];
  const value = changes?.value;

  // Ignore status updates — only process messages
  if (!value?.messages) {
    return NextResponse.json({ status: "ok" }, { status: 200 });
  }

  const message = value.messages[0];
  const contact = value.contacts?.[0];

  // Only handle text messages for now
  if (message.type !== "text") {
    return NextResponse.json({ status: "ok" }, { status: 200 });
  }

  const phone = message.from;
  const text = message.text.body;
  const whatsappMsgId = message.id;
  const contactName = contact?.profile?.name || phone;

  try {
    // Deduplicate: skip if we already stored this message
    const { data: existing } = await supabaseAdmin
      .from("messages")
      .select("id")
      .eq("whatsapp_msg_id", whatsappMsgId)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ status: "duplicate" }, { status: 200 });
    }

    // Find or create conversation
    let { data: conversation } = await supabaseAdmin
      .from("conversations")
      .select("*")
      .eq("phone", phone)
      .maybeSingle();

    if (!conversation) {
      const { data: newConv } = await supabaseAdmin
        .from("conversations")
        .insert({ phone, name: contactName })
        .select()
        .single();
      conversation = newConv;
    } else {
      // Update name and timestamp
      await supabaseAdmin
        .from("conversations")
        .update({ name: contactName, updated_at: new Date().toISOString() })
        .eq("id", conversation.id);
    }

    // Store user message
    await supabaseAdmin.from("messages").insert({
      conversation_id: conversation!.id,
      role: "user",
      content: text,
      whatsapp_msg_id: whatsappMsgId,
    });

    // Check mode — if human, don't auto-reply
    if (conversation!.mode === "human") {
      return NextResponse.json({ status: "stored" }, { status: 200 });
    }

    // Fetch recent conversation history for AI context
    const { data: history } = await supabaseAdmin
      .from("messages")
      .select("role, content")
      .eq("conversation_id", conversation!.id)
      .order("created_at", { ascending: true })
      .limit(20);

    const aiMessages = (history || []).map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

    // Get AI response
    const aiReply = await getAIResponse(aiMessages);

    // Send reply via WhatsApp
    await sendWhatsAppMessage(phone, aiReply);

    // Store AI response
    await supabaseAdmin.from("messages").insert({
      conversation_id: conversation!.id,
      role: "assistant",
      content: aiReply,
    });

    // Update conversation timestamp
    await supabaseAdmin
      .from("conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", conversation!.id);

    return NextResponse.json({ status: "ok" }, { status: 200 });
  } catch (error) {
    console.error("Webhook error:", error);
    // Still return 200 to prevent Meta retries
    return NextResponse.json({ status: "error" }, { status: 200 });
  }
}
