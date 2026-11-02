"use client";
import { use, useEffect, useState } from "react";
import { api, getToken } from "@/lib/api-client";
import { formatRupees } from "@/lib/money";

type Order = {
  id: number; status: string; subtotal: number; discount: number; total: number;
  items: { id: number; name: string; price: number; qty: number }[];
};

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/api/orders/${id}`).then((res) => (res.ok ? setOrder(res.data) : setError(res.data?.error ?? "Error")));
  }, [id]);

  async function downloadInvoice() {
    const res = await fetch(`/api/files/invoice/${id}`, { headers: { authorization: `Bearer ${getToken()}` } });
    const url = URL.createObjectURL(await res.blob());
    window.open(url);
  }

  if (error) return <p>{error}</p>;
  if (!order) return <p>Loading...</p>;
  return (
    <div className="card space-y-2">
      <h1 className="text-2xl font-bold">Order #{order.id}</h1>
      <p>Status: <b>{order.status}</b></p>
      {order.items.map((i) => <div key={i.id}>{i.qty} × {i.name} · {formatRupees(i.price * i.qty)}</div>)}
      <p>Subtotal {formatRupees(order.subtotal)} · Discount {formatRupees(order.discount)}</p>
      <p className="text-xl font-bold">Total {formatRupees(order.total)}</p>
      <button className="btn" onClick={downloadInvoice}>Download invoice</button>
    </div>
  );
}
