"use client";
import { useState } from "react";

export default function ResetPasswordPage() {
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const token = new URLSearchParams(window.location.search).get("token");
    const password = new FormData(e.currentTarget).get("password");
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const data = await res.json();
    setMessage(data.message ?? data.error);
  }

  return (
    <form onSubmit={onSubmit} className="card mx-auto max-w-sm space-y-3">
      <h1 className="text-2xl font-bold">Choose a new password</h1>
      <input name="password" type="password" className="input" placeholder="New password" required />
      <button className="btn w-full">Save password</button>
      {message && <p>{message}</p>}
    </form>
  );
}
