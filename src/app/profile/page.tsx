"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";

type Profile = { name: string; email: string; phone: string | null };

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    api("/api/profile").then((res) => setProfile(res.data));
  }, []);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = await api("/api/profile", { method: "PATCH", body: Object.fromEntries(new FormData(e.currentTarget)) });
    setMessage(res.ok ? "Saved" : res.data?.error);
  }

  if (!profile) return <p>Loading...</p>;
  return (
    <form onSubmit={save} className="card max-w-md space-y-3">
      <h1 className="text-2xl font-bold">Your profile</h1>
      <p>{profile.email}</p>
      <input name="name" className="input" defaultValue={profile.name} />
      <input name="phone" className="input" defaultValue={profile.phone ?? ""} />
      <button className="btn">Save</button> <span>{message}</span>
    </form>
  );
}
