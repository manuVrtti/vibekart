"use client";
import { useState } from "react";
import { api } from "@/lib/api-client";

type Message = { role: "user" | "assistant"; content: string };

export default function AssistantPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");

  async function send() {
    const next: Message[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setText("");
    const res = await api("/api/assistant/chat", { method: "POST", body: { messages: next } });
    const reply = res.ok ? res.data.reply : res.data?.error ?? "Something went wrong";
    setMessages([...next, { role: "assistant", content: reply }]);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <h1 className="text-2xl font-bold">Shopping assistant</h1>
      {messages.map((m, i) => (
        <div key={i} className={`card ${m.role === "user" ? "ml-12 bg-indigo-50" : "mr-12"}`}>{m.content}</div>
      ))}
      <div className="flex gap-2">
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about products or orders" />
        <button className="btn" onClick={send} disabled={!text}>Send</button>
      </div>
    </div>
  );
}
