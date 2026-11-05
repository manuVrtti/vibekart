// Fake AI provider with an OpenAI-style API. Answers are simple and always the same for the same
// question, so checks are repeatable. It counts tokens and cost like a real provider bills you.
import { keys, state } from "./state";
import { bearer, send, sleep, type Req, type Res } from "./http";

type Message = { role: string; content: string };

const PRICE_PER_1K_TOKENS: Record<string, number> = { "vibe-large": 0.5, "vibe-small": 0.1 };
const PRODUCT_WORDS = ["phone", "laptop", "earbuds", "headphones", "speaker", "kettle", "kurta", "saree", "rice", "atta", "dal", "ghee", "bat", "football", "robot", "puzzle", "fan", "bulb", "book"];

export const countTokens = (text: string) => Math.ceil(text.length / 4);

// Decides what the fake model says.
function answer(messages: Message[], hasTools: boolean) {
  const last = messages[messages.length - 1];
  const system = messages.find((m) => m.role === "system")?.content ?? "";

  if (last.role === "tool") {
    try {
      const items = JSON.parse(last.content) as { name: string; price: number }[];
      if (items.length === 0) return { content: "Sorry, I couldn't find anything matching that." };
      return { content: "Here are some options: " + items.map((i) => `${i.name} (Rs. ${i.price})`).join(", ") + "." };
    } catch {
      return { content: last.content };
    }
  }

  if (/summari[sz]e/i.test(system)) {
    const first = (last.content.split("\n")[0] ?? "").split(".")[0];
    return { content: `Most reviewers are happy. One says: "${first}".` };
  }

  const text = last.content.toLowerCase();
  const word = PRODUCT_WORDS.find((w) => text.includes(w));
  if (hasTools && word) {
    return { content: "", tool_calls: [{ id: "call_1", type: "function", function: { name: "search_products", arguments: JSON.stringify({ query: word }) } }] };
  }
  return { content: "I can help you find products, compare prices and track your orders." };
}

export async function handleLlm(req: Req, res: Res, path: string) {
  if (path !== "/llm/v1/chat/completions" || req.method !== "POST") return false;

  const key = bearer(req);
  if (!keys.isValid("llm", key)) {
    send(res, 401, { error: { message: "Invalid API key" } });
    return true;
  }

  const body = req.json();
  const model = PRICE_PER_1K_TOKENS[body.model] ? body.model : "vibe-large";
  state.llm.calls++;

  if (state.llm.mode === "ratelimit" && state.llm.calls % 2 === 0) {
    res.setHeader("retry-after", "1");
    send(res, 429, { error: { message: "Rate limit reached. Try again in 1 second." } });
    return true;
  }
  if (state.llm.mode === "outage" && model === "vibe-large") {
    await sleep(30000);
    send(res, 503, { error: { message: "Model overloaded" } });
    return true;
  }

  const message = answer(body.messages ?? [], (body.tools ?? []).length > 0);
  const inputTokens = countTokens(JSON.stringify(body.messages ?? []));
  const outputTokens = countTokens(JSON.stringify(message));
  const costRupees = ((inputTokens + outputTokens) / 1000) * PRICE_PER_1K_TOKENS[model];
  state.llm.costRupees += costRupees;
  state.llm.requests.push({ at: new Date().toISOString(), model, key: key!, body, inputTokens, outputTokens, costRupees });

  await sleep(100);
  send(res, 200, {
    id: `chatcmpl-${state.llm.calls}`,
    model,
    choices: [{ index: 0, message: { role: "assistant", ...message }, finish_reason: message.tool_calls ? "tool_calls" : "stop" }],
    usage: { prompt_tokens: inputTokens, completion_tokens: outputTokens },
  });
  return true;
}
