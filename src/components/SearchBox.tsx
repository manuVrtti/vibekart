"use client";
import { useState } from "react";
import Link from "next/link";

type Result = { id: number; name: string; price: number };

export default function SearchBox() {
  const [results, setResults] = useState<Result[]>([]);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const q = e.target.value;
    if (!q) return setResults([]);
    const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
    const data = await res.json();
    setResults(data.products ?? []);
  }

  return (
    <div className="relative">
      <input className="input" placeholder="Search products..." onChange={onChange} />
      {results.length > 0 && (
        <ul className="absolute z-10 mt-1 w-full rounded bg-white shadow">
          {results.map((p) => (
            <li key={p.id}>
              <Link href={`/products/${p.id}`} className="block px-3 py-2 hover:bg-gray-100">
                {p.name} · ₹{p.price}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
