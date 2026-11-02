"use client";
import { useState } from "react";
import { saveLogin } from "@/lib/api-client";

export default function OtpLoginPage() {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function post(path: string, body: unknown) {
    const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return { ok: res.ok, data: await res.json() };
  }

  async function sendOtp() {
    const res = await post("/api/auth/send-otp", { phone });
    if (res.ok) setSent(true);
    else setError(res.data.error);
  }

  async function verify() {
    const res = await post("/api/auth/verify-otp", { phone, code });
    if (!res.ok) return setError(res.data.error);
    saveLogin(res.data.token, res.data.user);
    window.location.href = "/";
  }

  return (
    <div className="card mx-auto max-w-sm space-y-3">
      <h1 className="text-2xl font-bold">Login with OTP</h1>
      <input className="input" placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <button className="btn w-full" onClick={sendOtp}>Send OTP</button>
      {sent && (
        <>
          <input className="input" placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn w-full" onClick={verify}>Verify</button>
        </>
      )}
      {error && <p className="text-red-600">{error}</p>}
    </div>
  );
}
