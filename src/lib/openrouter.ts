import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

export async function getAIResponse(
  messages: { role: "user" | "assistant"; content: string }[]
) {
  const systemPrompt =
    process.env.AI_SYSTEM_PROMPT ||
    "You are a helpful WhatsApp assistant. Be concise and friendly.";

  const response = await openai.chat.completions.create({
    model: process.env.OPENROUTER_MODEL || "openai/gpt-4o",
    messages: [{ role: "system", content: systemPrompt }, ...messages],
    max_tokens: 1024,
  });

  return response.choices[0]?.message?.content || "Sorry, I could not generate a response.";
}
