"use client";
import { useState } from "react";
import { api } from "@/lib/api-client";

export default function ReviewForm({ productId }: { productId: number }) {
  const [body, setBody] = useState("");
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");

  async function submit() {
    const res = await api(`/api/products/${productId}/reviews`, { method: "POST", body: { rating, body } });
    if (res.ok) window.location.reload();
    else setMessage(res.data?.error ?? "Could not save review");
  }

  return (
    <div className="card mt-4 space-y-2">
      <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="input w-24">
        {[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}
      </select>
      <textarea className="input" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a review" />
      <button className="btn" onClick={submit}>Post review</button> <span>{message}</span>
    </div>
  );
}
