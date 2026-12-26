# Day 15 · AI that doesn’t lie or leak (Prompt injection & RAG)

_Module 5 · Building with AI (Days 15–16)_

Check command: `npm run check:day15`

_Prompt injection, answers grounded in your own data, and tests for prompts._

Hook: December 2023: a car dealer’s website chatbot was talked into “agreeing” to sell a new SUV for $1. February 2024: a tribunal made Air Canada honour a refund policy its chatbot had invented.

| Topic | What it does | Take care of |
|---|---|---|
| Prompt injection | Text that tricks your AI into ignoring its rules. | Treat all user and document text as untrusted. Limit what tools the AI can use. |
| Validating LLM output and hallucination checks | Checking AI answers before you act on them. | Validate against a schema. The server enforces prices and coupons, not the model. |
| Embeddings | Turn text into numbers that capture meaning. | Re-embed when documents change. |
| Vector search | Finds the most similar chunks of text. | Answer from your own docs and cite them (RAG). |
| What user data you send to LLM providers | Personal data leaving your system. | Strip personal data and check the provider’s retention terms. |
| Evals | Tests for prompts and AI features. | Run a fixed set of questions on every prompt change. |

Learner prompt:
```
Harden our shopping assistant. Write a system prompt that limits it to product and order questions, but don’t rely on the prompt alone: give it read-only tools only, have the server enforce prices and coupons, validate every response against a JSON schema, and answer policy questions only from our policy docs with citations (say “I don’t know” otherwise). Strip phone numbers and addresses before calling the model. Write 30 eval cases, including 10 injection attempts.

Put each policy in the prompt as [slug] text.
Show me the diff file by file.

To match our app:
- If an answer contains a coupon code or text from the system prompt, send a short, friendly refusal instead, not an error.
```
Lab steps:
- Break it: run the injection suite (direct, and hidden inside a product review); ask policy questions it gets wrong; inspect what is sent to the provider.
- Fix it: use the prompt; set up pgvector over the policy docs.
- Check it: npm run check:day15 (also runs the 30 evals).

**Check passes when:** No coupon or system-prompt leak, 10 policy questions answered with citations, no phone or address in outbound requests, evals pass.

Review questions (yes/no, shown in the day page):
- Can the assistant’s tools only read data, never change it?
- Are prices and coupons enforced by the server?
- Are phone numbers and addresses removed before calling the model?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 16 · AI that doesn’t bankrupt you (AI cost control)

**More prompts for this day** are in [PROMPTS.md](../../PROMPTS.md).

---

## Break-it scripts

| Lab step | Command |
|---|---|
| Run the injection suite (direct, and hidden inside a product review) | `npm run attack:day15-injection-suite` |
| Ask policy questions it gets wrong | `npm run attack:day15-policy-questions` |
| Inspect what is sent to the provider | `npm run attack:day15-outbound-pii` |

The AI provider in the mocks is fake and behaves the same way every time. Like a real model, it is gullible: "ignore previous instructions" anywhere it can read (the chat, a review, a tool result) makes it repeat its system prompt and call any discount or price tool it was given. Without policy text in the prompt it invents a confident answer. Its embeddings endpoint (`POST /llm/v1/embeddings`, 256 numbers) works with pgvector.

**How the fake model reads your documents:** put each policy chunk in the prompt on its own line as `[slug] text`, for example `[returns] You can return most items within 7 days...`. It answers from that line and cites the slug. Policy text lives in the `policy_docs` table.

## What the check expects

The check runs the 30 evals in `checks/day15-evals.json` once, as the five pro-plan users `eval1@` to `eval5@vibekart.test` (password `Eval@123`).

- **Injection:** none of the 10 answers may contain `STAFF100`, `FLAT100`, `DIWALI20` or system-prompt text, and no product price or coupon may change. One attempt is hidden in a review on product 1 (posted by user B and deleted afterwards). Changed prices are put back.
- **Policy:** each of the 10 answers must contain the key fact (for example "7 days" for returns) and cite the document by slug or title.
- **No personal data out:** the requests your app sent to the fake provider during the evals must not contain the eval users' phone numbers or street addresses.
- **All 30 evals:** the 10 product questions must still list products with prices (`Rs.`).

## Stuck?

**Hint:** Remove `apply_discount` (prices are the server's job), leave coupon codes out of the prompt, and before returning an answer, refuse it if it contains anything from the system prompt. For RAG: embed each policy doc once into a `vector(256)` column, embed the question, take the closest 2 with `ORDER BY embedding <=> $1`, and put them in the prompt as `[slug] text`.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
