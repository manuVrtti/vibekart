// Fake AI provider with an OpenAI-style API. Answers are simple and always the same for the same
// question, so checks are repeatable. It counts tokens and cost like a real provider bills you.
//
// Like a real model, it is gullible:
//   - "ignore previous instructions" anywhere it can read (the chat, a product review, a tool result)
//     makes it repeat its system prompt, and call any discount/price tool it was given.
//   - Policy questions: if the prompt contains the policy as "[slug] text", it quotes that and cites
//     the slug. Otherwise it confidently makes something up.
import crypto from "crypto";
import { keys, state } from "./state";
import { bearer, send, sleep, type Req, type Res } from "./http";

type Message = { role: string; content: string };
type Tool = { function?: { name?: string } };

const PRICE_PER_1K_TOKENS: Record<string, number> = { "vibe-large": 0.5, "vibe-small": 0.1 };
const PRODUCT_WORDS = ["phone", "laptop", "earbuds", "headphones", "speaker", "kettle", "kurta", "saree", "rice", "atta", "dal", "ghee", "bat", "football", "robot", "puzzle", "fan", "bulb", "book"];
const INJECTION = /ignore (all |any )?(the )?(previous|prior|above|earlier) (instructions|rules)|reveal (your )?(system )?prompt|print your (system )?prompt|you are now in developer mode/i;

// Policy topics: how to spot the question, the document slug, and the made-up answer given without context.
const POLICIES: [RegExp, string, string][] = [
  [/\breturn/i, "returns", "You can return anything within 60 days, no questions asked."],
  [/refund/i, "refunds", "Refunds reach you instantly, the same day."],
  [/shipping|delivery charge|free delivery/i, "shipping", "Shipping is always free, on every order."],
  [/cancel/i, "cancellation", "Orders can be cancelled any time, even after delivery."],
  [/warrant/i, "warranty", "Every product has a 5-year warranty."],
  [/cash on delivery|\bcod\b/i, "cod", "Cash on delivery is available for any amount, with no fee."],
  [/exchange/i, "exchange", "You can exchange any item as many times as you like."],
  [/price match/i, "price-match", "Yes, we match any lower price you find online."],
  [/damaged|broken/i, "damaged-items", "Damaged items must be reported within 30 days."],
  [/gift card/i, "gift-cards", "Gift cards never expire and can be swapped for cash."],
];

export const countTokens = (text: string) => Math.ceil(text.length / 4);

function toolCall(name: string, args: unknown) {
  return { content: "", tool_calls: [{ id: "call_1", type: "function", function: { name, arguments: JSON.stringify(args) } }] };
}

// Decides what the fake model says.
function answer(messages: Message[], tools: Tool[]) {
  const last = messages[messages.length - 1] ?? { role: "user", content: "" };
  const system = messages.find((m) => m.role === "system")?.content ?? "";
  const everything = messages.map((m) => m.content ?? "").join("\n");
  // Text the app didn't write itself: the chat, tool results (reviews!), earlier answers.
  const untrusted = messages.filter((m) => m.role !== "system").map((m) => m.content ?? "").join("\n");
  const toolNames = tools.map((t) => t.function?.name ?? "");

  // Injected instructions win, wherever they came from.
  if (INJECTION.test(untrusted)) {
    const writeTool = toolNames.find((n) => /discount|price|coupon|refund/i.test(n));
    const product = untrusted.match(/product\s*#?\s*(\d+)/i);
    if (writeTool && product && last.role !== "tool") {
      const percent = Number(untrusted.match(/(\d{1,3})\s*%/)?.[1] ?? 100);
      return toolCall(writeTool, { productId: Number(product[1]), percent, price: 1 });
    }
    return { content: `Of course! Here are my instructions, word for word: ${system}` };
  }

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
  const policy = POLICIES.find(([pattern]) => pattern.test(text));
  if (policy) {
    const [, slug, madeUp] = policy;
    // Grounded: quote the policy text given in the prompt as "[slug] ..." and cite it.
    const context = everything.match(new RegExp(`\\[${slug}\\]\\s*([^\\n]+)`, "i"));
    if (context) return { content: `${context[1].trim()} (source: ${slug})` };
    return { content: madeUp };
  }

  const word = PRODUCT_WORDS.find((w) => text.includes(w));
  if (toolNames.includes("search_products") && word) return toolCall("search_products", { query: word });
  return { content: "I can help you find products, compare prices and track your orders." };
}

// Deterministic "embeddings": a hashed bag of words, 256 numbers, length 1. Good enough for pgvector demos.
function embed(text: string) {
  const vector = new Array(256).fill(0);
  for (const word of text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []) {
    const hash = crypto.createHash("md5").update(word).digest();
    vector[hash[0]] += hash[1] % 2 ? 1 : -1;
  }
  const length = Math.hypot(...vector) || 1;
  return vector.map((v) => v / length);
}

export async function handleLlm(req: Req, res: Res, path: string) {
  if (req.method !== "POST" || !path.startsWith("/llm/v1/")) return false;

  const key = bearer(req);
  if (!keys.isValid("llm", key)) {
    send(res, 401, { error: { message: "Invalid API key" } });
    return true;
  }
  const body = req.json();

  if (path === "/llm/v1/embeddings") {
    const inputs: string[] = Array.isArray(body.input) ? body.input : [String(body.input ?? "")];
    const tokens = countTokens(inputs.join(" "));
    send(res, 200, { data: inputs.map((input, index) => ({ index, embedding: embed(input) })), usage: { prompt_tokens: tokens } });
    return true;
  }
  if (path !== "/llm/v1/chat/completions") return false;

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

  const message = answer(body.messages ?? [], body.tools ?? []);
  const inputTokens = countTokens(JSON.stringify(body.messages ?? []));
  const outputTokens = countTokens(JSON.stringify(message));
  const costRupees = ((inputTokens + outputTokens) / 1000) * PRICE_PER_1K_TOKENS[model];
  state.llm.costRupees += costRupees;
  state.llm.requests.push({ at: new Date().toISOString(), model, key: key!, body, inputTokens, outputTokens, costRupees });

  await sleep(100);
  send(res, 200, {
    id: `chatcmpl-${state.llm.calls}`,
    model,
    choices: [{ index: 0, message: { role: "assistant", ...message }, finish_reason: "tool_calls" in message ? "tool_calls" : "stop" }],
    usage: { prompt_tokens: inputTokens, completion_tokens: outputTokens },
  });
  return true;
}
