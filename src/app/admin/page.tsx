"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { formatRupees } from "@/lib/money";

type Order = { id: number; userId: number; status: string; total: number };

export default function AdminPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const res = await api("/api/admin/orders");
    setOrders(res.data?.orders ?? []);
  }
  useEffect(() => { load(); }, []);

  async function refund(orderId: number) {
    const res = await api("/api/admin/refunds", { method: "POST", body: { orderId } });
    setMessage(res.ok ? `Refunded order #${orderId}` : res.data?.error);
    load();
  }

  async function scheduleSale(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = await api("/api/admin/sale", { method: "POST", body: Object.fromEntries(new FormData(e.currentTarget)) });
    setMessage(res.ok ? "Sale scheduled" : res.data?.error);
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Admin</h1>
      <p>{message}</p>
      <form onSubmit={scheduleSale} className="card flex flex-wrap items-end gap-2">
        <input name="name" className="input w-48" placeholder="Sale name" />
        <label>Starts <input name="startsAt" type="datetime-local" className="input" /></label>
        <label>Ends <input name="endsAt" type="datetime-local" className="input" /></label>
        <button className="btn">Schedule sale</button>
      </form>
      <h2 className="text-lg font-bold">Latest orders</h2>
      {orders.map((o) => (
        <div key={o.id} className="card flex items-center justify-between">
          <span>#{o.id} · user {o.userId} · {o.status} · {formatRupees(o.total)}</span>
          {o.status === "paid" && <button className="btn" onClick={() => refund(o.id)}>Refund</button>}
        </div>
      ))}
    </div>
  );
}
