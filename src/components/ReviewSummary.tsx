"use client";
import { useState } from "react";

const LLM_URL = process.env.NEXT_PUBLIC_LLM_URL || "http://localhost:4000/llm";

// Asks the AI for a one-line summary of the reviews, straight from the browser.
export default function ReviewSummary({ reviews }: { reviews: string[] }) {
  const [summary, setSummary] = useState("");

  async function summarise() {
    setSummary("Thinking...");
    const res = await fetch(`${LLM_URL}/v1/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.NEXT_PUBLIC_AI_KEY}` },
      body: JSON.stringify({
        model: "vibe-small",
        messages: [
          { role: "system", content: "Summarise these product reviews in one sentence." },
          { role: "user", content: reviews.join("\n") },
        ],
      }),
    });
    const data = await res.json();
    setSummary(data.choices?.[0]?.message?.content ?? "No summary available");
  }

  if (reviews.length === 0) return null;
  return (
    <div className="my-4">
      <button className="text-indigo-600 underline" onClick={summarise}>✨ Summarise reviews with AI</button>
      {summary && <p className="mt-2 italic">{summary}</p>}
    </div>
  );
}
