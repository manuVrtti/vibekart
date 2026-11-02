"use client";
import { useState } from "react";

const MOCKS_URL = process.env.NEXT_PUBLIC_MOCKS_URL || "http://localhost:4000";
const EMAIL_API_KEY = "sk-vibekart-mail-iDDjawiXPjw27r1fDkZQLHIE";

export default function ContactForm() {
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    await fetch(`${MOCKS_URL}/email/send`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${EMAIL_API_KEY}` },
      body: JSON.stringify({
        to: "support@vibekart.test",
        subject: `Contact form: ${form.get("name")}`,
        text: `${form.get("email")} wrote: ${form.get("message")}`,
      }),
    });
    setSent(true);
  }

  if (sent) return <p>Thanks! We will reply soon.</p>;
  return (
    <form onSubmit={onSubmit} className="card max-w-md space-y-3">
      <input name="name" className="input" placeholder="Your name" required />
      <input name="email" type="email" className="input" placeholder="Your email" required />
      <textarea name="message" className="input" placeholder="Message" required />
      <button className="btn">Send</button>
    </form>
  );
}
