// Calls the AI provider (the fake one in mocks/ while developing). OpenAI-style chat API.
const LLM_BASE_URL = process.env.LLM_BASE_URL || "http://localhost:4000/llm";

export type ChatMessage = { role: "system" | "user" | "assistant" | "tool"; content: string };

export async function chat(messages: ChatMessage[], tools: unknown[] = []) {
  const res = await fetch(`${LLM_BASE_URL}/v1/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${process.env.NEXT_PUBLIC_AI_KEY}`,
    },
    body: JSON.stringify({ model: "vibe-large", messages, tools }),
  });
  if (!res.ok) throw new Error(`AI provider error ${res.status}`);
  const data = await res.json();
  return data.choices[0].message as { content: string; tool_calls?: { function: { name: string; arguments: string } }[] };
}
