"use client";
import { useState } from "react";
import Link from "next/link";
import { saveLogin } from "@/lib/api-client";

export default function LoginPage() {
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error);
    saveLogin(data.token, data.user);
    const next = new URLSearchParams(window.location.search).get("next") || "/";
    window.location.href = `/auth/continue?next=${encodeURIComponent(next)}`;
  }

  return (
    <form onSubmit={onSubmit} className="card mx-auto max-w-sm space-y-3">
      <h1 className="text-2xl font-bold">Login</h1>
      <input name="email" type="email" className="input" placeholder="Email" required />
      <input name="password" type="password" className="input" placeholder="Password" required />
      {error && <p className="text-red-600">{error}</p>}
      <button className="btn w-full">Login</button>
      <a href="/api/auth/google" className="block rounded border p-2 text-center">Continue with Google</a>
      <a href="/api/auth/github" className="block rounded border p-2 text-center">Continue with GitHub</a>
      <div className="flex justify-between text-sm">
        <Link href="/login/otp">Login with OTP</Link>
        <Link href="/forgot-password">Forgot password?</Link>
        <Link href="/signup">Sign up</Link>
      </div>
    </form>
  );
}
