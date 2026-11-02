"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { formatRupees } from "@/lib/money";
import { payInBrowser } from "@/lib/pay-in-browser";

type Address = { id: number; name: string; line1: string; city: string; pincode: string };

export default function CheckoutPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState<number | null>(null);
  const [coupon, setCoupon] = useState("");
  const [message, setMessage] = useState("");

  async function loadAddresses() {
    const res = await api("/api/addresses");
    if (res.status === 401) window.location.href = "/login?next=/checkout";
    const list: Address[] = res.data?.addresses ?? [];
    setAddresses(list);
    if (list[0]) setAddressId(list[0].id);
  }
  useEffect(() => { loadAddresses(); }, []);

  async function addAddress(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await api("/api/addresses", { method: "POST", body: Object.fromEntries(new FormData(e.currentTarget)) });
    loadAddresses();
  }

  async function placeOrder() {
    setMessage("Placing your order...");
    const res = await api("/api/orders", { method: "POST", body: { addressId, couponCode: coupon || undefined } });
    if (!res.ok) return setMessage(res.data?.error ?? "Something went wrong");
    const order = res.data;
    setMessage(`Order #${order.id} placed. Total ${formatRupees(order.total)}. Opening payment...`);
    const payment = await payInBrowser(order.razorpayOrderId, order.total);
    await api("/api/payments/success", { method: "POST", body: { orderId: order.id, ...payment } });
    window.location.href = `/orders/${order.id}`;
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold">Checkout</h1>
        <h2 className="font-bold">Deliver to</h2>
        {addresses.map((a) => (
          <label key={a.id} className="card flex gap-2">
            <input type="radio" checked={addressId === a.id} onChange={() => setAddressId(a.id)} />
            {a.name}, {a.line1}, {a.city} {a.pincode}
          </label>
        ))}
        <form onSubmit={addAddress} className="card space-y-2">
          <div className="font-bold">Add an address</div>
          <input name="name" className="input" placeholder="Full name" />
          <input name="line1" className="input" placeholder="Address" />
          <input name="city" className="input" placeholder="City" />
          <input name="state" className="input" placeholder="State" />
          <input name="pincode" className="input" placeholder="Pincode" />
          <input name="phone" className="input" placeholder="Phone" />
          <button className="btn">Save address</button>
        </form>
      </div>
      <div className="card h-fit space-y-3">
        <input className="input" placeholder="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value)} />
        <button className="btn w-full" disabled={!addressId} onClick={placeOrder}>Place order and pay</button>
        <p>{message}</p>
      </div>
    </div>
  );
}
