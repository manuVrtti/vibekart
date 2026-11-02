"use client";
import { useState } from "react";
import { api } from "@/lib/api-client";

export default function AddToCart({ productId }: { productId: number }) {
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState("");

  async function add() {
    const res = await api("/api/cart", { method: "POST", body: { productId, qty } });
    setMessage(res.status === 401 ? "Please log in first" : res.data?.error ?? "Added to cart");
  }

  return (
    <div className="flex items-center gap-2">
      <input type="number" min={1} max={10} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="input w-20" />
      <button className="btn" onClick={add}>Add to cart</button>
      <span className="text-sm">{message}</span>
    </div>
  );
}
