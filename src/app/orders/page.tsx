"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api-client";
import { formatRupees } from "@/lib/money";

type Order = { id: number; status: string; total: number; createdAt: string };

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  useEffect(() => {
    api("/api/me/orders").then((res) => setOrders(res.data?.orders ?? []));
  }, []);

  async function remove(id: number) {
    if (!confirm(`Delete order #${id}?`)) return;
    const res = await api(`/api/orders/${id}`, { method: "DELETE" });
    if (res.ok) setOrders((list) => (list ?? []).filter((o) => o.id !== id));
    else alert(res.data?.error ?? "Could not delete the order");
  }

  if (!orders) return <p>Loading...</p>;
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Your orders</h1>
      {orders.length === 0 && <p>No orders yet.</p>}
      {orders.map((o) => (
        <div key={o.id} className="card flex justify-between">
          <Link href={`/orders/${o.id}`}>Order #{o.id} · {new Date(o.createdAt).toLocaleDateString("en-IN")}</Link>
          <span>
            {o.status} · {formatRupees(o.total)} ·{" "}
            <a className="text-indigo-600 underline" href={`/api/files/download?name=${o.id}.pdf`}>Invoice</a>
            {o.status === "pending" && (
              <>
                {" · "}
                <button className="text-red-600 underline" onClick={() => remove(o.id)}>Delete</button>
              </>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}
