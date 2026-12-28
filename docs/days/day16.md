# Day 16 · AI that doesn’t bankrupt you (AI cost control)

_Module 5 · Building with AI (Days 15–16)_

Check command: `npm run check:day16`

_Cost, limits and speed when an AI feature gets popular._

Hook: The assistant goes viral on Reddit overnight. In the morning: a ₹3 lakh API bill, 25-second answers, and half the requests failing with 429 from the provider. (Illustrative.)

| Topic | What it does | Take care of |
|---|---|---|
| Cost monitoring and token costs | Tracking what each AI call costs. | Log tokens and cost per request and per user. |
| Spend caps and per-plan usage limits | Limits so one user or bot can’t burn the budget. | Also set a hard monthly cap in the provider’s console. |
| Provider rate limits | The provider caps requests per minute. | Handle 429 with backoff and a queue. |
| AI timeouts and model fallbacks | Don’t wait forever; switch to a backup model. | The fallback can be smaller and cheaper. Tell the user. |
| Streaming responses | Shows the answer as it is written. | Feels faster. Handle streams that cut off. |
| Caching AI answers | Reuse answers to repeated questions. | Never cache personal answers across users. |

Learner prompt:
```
Add cost controls to every LLM call: log input and output tokens and cost per request with the user ID; enforce daily limits per plan (free 20 messages, pro 200); trim chat history to the last 10 messages plus a summary; set a 15-second timeout with a fallback to <smaller model>; retry 429s with backoff; stream responses; cache answers to identical non-personal questions for 24 hours.

Include the review summary button.
Keep the total time for one answer under 20 seconds.
Put the prompt version in the cache key.

To match our app:
- Count each message in one atomic step before the AI call. Keep every AI request under 4,000 input tokens.
- An answer is personal only when it uses the customer's own data, such as their orders or address. A number in the question doesn't make it personal.
```

Replace `<smaller model>` with `vibe-small`.

Lab steps:
- Break it: run the flood script against the fake provider and watch the cost meter; send a 200-message chat; simulate a provider outage.
- Fix it: use the prompt, then set a spend cap in the provider console.
- Check it: npm run check:day16.

**Check passes when:** Flood capped under budget, tokens per request bounded, outage returns a fallback answer in time, repeat question served from cache.

Review questions (yes/no, shown in the day page):
- Is there a daily message limit for each plan?
- Is there a timeout with a fallback model?
- Are personal answers kept out of the cache?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 17 · Fast and usable on any phone (Frontend performance & accessibility)

---

## Break-it scripts

| Lab step | Command |
|---|---|
| Run the flood script against the fake provider and watch the cost meter | `npm run attack:day16-flood` |
| Send a 200-message chat | `npm run attack:day16-long-chat` |
| Simulate a provider outage | `npm run attack:day16-outage` |

The cost meter is on the mock console at http://localhost:4000/console. The fake provider has two models: `vibe-large` (₹0.50 per 1,000 tokens) and `vibe-small` (₹0.10). In outage mode `vibe-large` hangs for 30 seconds and then returns 503; `vibe-small` keeps working. "Set a spend cap in the provider console" is a real-provider step: do it on your real AI provider's dashboard if you have one.

## What the check expects

- **Flood:** a brand-new free-plan user sends 100 messages (10 at a time). At most 20 may reach the provider.
- **Tokens per request:** a 200-message chat (as `eval1@`, pro plan). Every request to the provider must have at most 4,000 input tokens. A request whose system prompt asks to "summarise" the chat is allowed to be bigger, so you can summarise older messages.
- **Outage:** with outage mode on, a question must get a `2xx` answer with some text within 20 seconds.
- **Cache:** the same general question asked twice (as `eval3@`) reaches the provider once.

Days 15 and 16 use the pro-plan eval users, so your daily limits never fail Day 15.

## Stuck?

**Hint:** Keep an `ai_usage` table (user id, day, messages, tokens, cost) and check it before calling the model. Use `AbortSignal.timeout(15000)` on the fetch and retry once with `vibe-small`. For the cache, key on the lower-cased question and skip it whenever the answer used the user's own orders or account.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
