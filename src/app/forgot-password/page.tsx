"use client";
import { useState } from "react";

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = new FormData(e.currentTarget).get("email");
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    setMessage(data.message ?? data.error);
  }

  return (
    <form onSubmit={onSubmit} className="card mx-auto max-w-sm space-y-3">
      <h1 className="text-2xl font-bold">Forgot password</h1>
      <input name="email" type="email" className="input" placeholder="Email" required />
      <button className="btn w-full">Send reset link</button>
      {message && <p>{message}</p>}
    </form>
  );
}
