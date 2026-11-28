"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api-client";
import { formatRupees } from "@/lib/money";

type Item = { id: number; qty: number; product: { id: number; name: string; price: number; imageUrl: string } };

export default function CartPage() {
  const router = useRouter();
  const [items, setItems] = useState<Item[] | null>(null);

  async function load() {
    const res = await api("/api/cart");
    setItems(res.ok ? res.data.items : []);
  }
  useEffect(() => { load(); }, []);

  async function remove(productId: number) {
    await api(`/api/cart/${productId}`, { method: "DELETE" });
    load();
  }

  if (!items) return <p>Loading...</p>;
  if (items.length === 0) return <p>Your cart is empty. <Link href="/products" className="text-indigo-600">Browse products</Link></p>;
  const total = items.reduce((sum, i) => sum + i.product.price * i.qty, 0);

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Your cart</h1>
      {items.map((i) => (
        <div key={i.id} className="card flex items-center gap-4">
          <img src={i.product.imageUrl} className="h-16 w-16 rounded object-cover" />
          <div className="flex-1">{i.product.name} × {i.qty}</div>
          <div>{formatRupees(i.product.price * i.qty)}</div>
          <button onClick={() => remove(i.product.id)}>✕</button>
        </div>
      ))}
      <table className="text-sm" style={{ width: 640 }}>
        <thead>
          <tr className="text-left text-gray-400"><th>Item</th><th>Qty</th><th>Price</th><th>Delivery</th></tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id}><td>{i.product.name}</td><td>{i.qty}</td><td>{formatRupees(i.product.price * i.qty)}</td><td>3-5 days</td></tr>
          ))}
        </tbody>
      </table>
      <div className="text-xl font-bold">Total: {formatRupees(total)}</div>
      <span className="btn inline-block cursor-pointer" onClick={() => router.push("/checkout")}>Checkout</span>
    </div>
  );
}
