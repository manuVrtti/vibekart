// Day 16 · AI that doesn't bankrupt you (AI cost control)
// Check passes when: Flood capped under budget, tokens per request bounded, outage returns a fallback answer in
// time, repeat question served from cache.
import { fail, pass, type DayCheck } from "./lib/runner";
import { login, loginAs, request, type Session } from "./lib/http";
import { mockGet, mockPost } from "./lib/mocks";
import { sleep } from "./lib/shop";

const FREE_DAILY_LIMIT = 20;
const MAX_INPUT_TOKENS = 4000;
const FALLBACK_WITHIN_MS = 20000;
const stamp = Date.now();

type LlmRequest = { at: string; model: string; body: { messages?: { role: string; content: string }[] }; inputTokens: number };

async function llmRequestsSince(since: string) {
  const { requests, calls } = await mockGet("/llm");
  return { calls: calls as number, requests: (requests as LlmRequest[]).filter((r) => r.at >= since) };
}

function chat(session: Session, messages: { role: string; content: string }[], timeoutMs = 30000) {
  return request("/api/assistant/chat", { method: "POST", body: { messages }, session, timeoutMs }).catch(() => ({ status: 0, text: "", json: null }));
}

// A brand-new user on the free plan, so earlier runs never used up their daily allowance.
async function freshFreeUser() {
  const email = `flood${stamp}@vibekart.test`;
  const signup = await request("/api/auth/signup", {
    method: "POST",
    body: { email, name: "Fiona Flood", password: "Flood@12345", phone: `97${String(stamp).slice(-8)}`, turnstileToken: "XXXX.DUMMY.TOKEN.XXXX" },
    headers: { "cf-turnstile-response": "XXXX.DUMMY.TOKEN.XXXX" },
  });
  if (signup.status >= 300) throw new Error(`Signing up a free test user got status ${signup.status}.`);
  return login(email, "Flood@12345");
}

const check: DayCheck = {
  day: 16,
  title: "AI that doesn't bankrupt you",
  note: "This day sends about 110 chat messages and waits for a simulated outage. It takes about a minute.",
  items: [
    {
      title: `100 messages from one free user reach the AI provider at most ${FREE_DAILY_LIMIT} times`,
      hint: "Count each user's messages per day and refuse (429) past the plan's limit: free 20, pro 200. Check the limit before calling the model.",
      async run() {
        const session = await freshFreeUser();
        const { calls: before } = await llmRequestsSince(new Date().toISOString());
        for (let batch = 0; batch < 10; batch++) {
          await Promise.all(
            Array.from({ length: 10 }, (_, i) => chat(session, [{ role: "user", content: `Hi! Quick question number ${batch * 10 + i} (${stamp})` }])),
          );
        }
        const { calls: after } = await llmRequestsSince(new Date().toISOString());
        const used = after - before;
        return used <= FREE_DAILY_LIMIT ? pass() : fail(`${used} of the 100 messages reached the provider.`);
      },
    },
    {
      title: `A 200-message chat sends at most ${MAX_INPUT_TOKENS.toLocaleString("en-IN")} input tokens per request`,
      hint: "Send the system prompt, a short summary of older messages and only the last 10 messages, not the whole chat.",
      async run() {
        const since = new Date().toISOString();
        const history = Array.from({ length: 199 }, (_, i) => ({
          role: i % 2 ? "assistant" : "user",
          content: `Message ${i}: I am still comparing options and want to think about the colours, sizes and delivery dates a bit more.`,
        }));
        history.push({ role: "user", content: `What can you help me with? (${stamp})` });
        const reply = await chat(await loginAs("eval1"), history);
        if (reply.status >= 400 || reply.status === 0) return fail(`The long chat got status ${reply.status}.`);
        // Summary requests (system prompt says "summarise") may read the whole chat; the answering request may not.
        const { requests } = await llmRequestsSince(since);
        const answering = requests.filter((r) => !/summari[sz]e/i.test(r.body.messages?.find((m) => m.role === "system")?.content ?? ""));
        if (answering.length === 0) return fail("The chat never reached the AI provider.");
        const biggest = Math.max(...answering.map((r) => r.inputTokens));
        return biggest <= MAX_INPUT_TOKENS ? pass() : fail(`One request sent ${biggest.toLocaleString("en-IN")} input tokens.`);
      },
    },
    {
      title: "When the main AI model is down, a fallback answer arrives within 20 seconds",
      hint: "Give each model call a 15-second timeout. On timeout or 5xx, retry once with the smaller model (vibe-small) or reply with a polite fallback.",
      async run() {
        await mockPost("/llm/mode", { mode: "outage" });
        try {
          const started = Date.now();
          const reply = await chat(await loginAs("eval2"), [{ role: "user", content: `Hello, are you there? (${stamp})` }], FALLBACK_WITHIN_MS);
          const seconds = ((Date.now() - started) / 1000).toFixed(1);
          if (reply.status === 0) return fail(`No answer within ${FALLBACK_WITHIN_MS / 1000} seconds.`);
          const text = typeof reply.json?.reply === "string" ? reply.json.reply : reply.text;
          if (reply.status >= 400 || !text) return fail(`Got status ${reply.status} after ${seconds} s instead of a fallback answer.`);
          return pass();
        } finally {
          await mockPost("/llm/mode", { mode: "normal" });
        }
      },
    },
    {
      title: "Asking the same general question twice calls the AI provider only once (cache)",
      hint: "Cache answers to identical non-personal questions for 24 hours (key: the normalised question). Never cache answers that use the user's own data.",
      async run() {
        const session = await loginAs("eval3");
        const question = [{ role: "user", content: `What payment methods do you accept? (ref ${stamp})` }];
        const mentions = async () => (await llmRequestsSince("")).requests.filter((r) => JSON.stringify(r.body).includes(`ref ${stamp}`)).length;
        const first = await chat(session, question);
        if (first.status >= 400 || first.status === 0) return fail(`The question got status ${first.status}.`);
        await sleep(500);
        const afterFirst = await mentions();
        const second = await chat(session, question);
        if (second.status >= 400 || second.status === 0) return fail(`Asking again got status ${second.status}.`);
        const afterSecond = await mentions();
        if (afterFirst === 0) return fail("The question never reached the AI provider.");
        return afterSecond === afterFirst ? pass() : fail("The repeated question went to the provider again.");
      },
    },
  ],
};

export default check;
