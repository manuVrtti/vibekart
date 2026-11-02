"use client";
import { useState } from "react";
import { saveLogin } from "@/lib/api-client";

export default function SignupPage() {
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error);
    saveLogin(data.token, data.user);
    window.location.href = "/";
  }

  return (
    <form onSubmit={onSubmit} className="card mx-auto max-w-sm space-y-3">
      <h1 className="text-2xl font-bold">Create account</h1>
      <input name="name" className="input" placeholder="Full name" required />
      <input name="email" type="email" className="input" placeholder="Email" required />
      <input name="phone" className="input" placeholder="Phone (optional)" />
      <input name="password" type="password" className="input" placeholder="Password" required />
      {error && <p className="text-red-600">{error}</p>}
      <button className="btn w-full">Sign up</button>
    </form>
  );
}
