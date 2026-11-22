"use client";
import { useEffect, useState } from "react";
import { api, getToken } from "@/lib/api-client";

type Product = { id: number; name: string; price: number; stock: number; imageUrl: string };

export default function SellerPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const res = await api("/api/seller/products");
    if (!res.ok) return setMessage(res.data?.error ?? "Sellers only");
    setProducts(res.data.products);
  }
  useEffect(() => { load(); }, []);

  async function addProduct(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    const res = await api("/api/seller/products", {
      method: "POST",
      body: { ...form, price: Number(form.price), mrp: Number(form.mrp), stock: Number(form.stock) },
    });
    setMessage(res.ok ? `Added ${res.data.name}` : res.data?.error);
    load();
  }

  async function updatePrice(id: number, price: number) {
    await api(`/api/seller/products/${id}`, { method: "PATCH", body: { price } });
    load();
  }

  async function upload(productId: number, file: File) {
    const form = new FormData();
    form.append("file", file);
    form.append("productId", String(productId));
    await fetch("/api/uploads", { method: "POST", headers: { authorization: `Bearer ${getToken()}` }, body: form });
    load();
  }

  async function importFromLink(productId: number, url: string) {
    const res = await api("/api/uploads/from-url", { method: "POST", body: { url, productId } });
    setMessage(res.ok ? "Image imported" : res.data?.error);
    load();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Seller dashboard</h1>
      <p>{message}</p>
      <form onSubmit={addProduct} className="card grid gap-2 md:grid-cols-3">
        <input name="name" className="input" placeholder="Product name" />
        <input name="category" className="input" placeholder="Category" />
        <input name="description" className="input" placeholder="Description" />
        <input name="price" className="input" placeholder="Price (₹)" />
        <input name="mrp" className="input" placeholder="MRP (₹)" />
        <input name="stock" className="input" placeholder="Stock" />
        <button className="btn">Add product</button>
      </form>
      <h2 className="text-lg font-bold">Newest products</h2>
      {products.map((p) => (
        <div key={p.id} className="card flex items-center gap-4">
          <img src={p.imageUrl} className="h-12 w-12 rounded object-cover" />
          <div className="flex-1">#{p.id} {p.name} · {p.stock} in stock</div>
          <input
            className="input w-28"
            defaultValue={p.price}
            onBlur={(e) => updatePrice(p.id, Number(e.target.value))}
          />
          <input type="file" onChange={(e) => e.target.files?.[0] && upload(p.id, e.target.files[0])} />
          <input
            className="input w-48"
            placeholder="or paste an image link"
            onKeyDown={(e) => e.key === "Enter" && importFromLink(p.id, e.currentTarget.value)}
          />
        </div>
      ))}
    </div>
  );
}
