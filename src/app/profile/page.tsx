"use client";
import { useEffect, useState } from "react";
import { api, getToken } from "@/lib/api-client";

type Profile = { name: string; email: string; phone: string | null };
type Address = { id: number; name: string; line1: string; city: string; pincode: string };

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api("/api/profile").then((res) => setProfile(res.data));
    // Saved addresses come straight from the data API with the public key.
    fetch("/api/data/addresses", {
      headers: { apikey: process.env.NEXT_PUBLIC_DATA_KEY ?? "", authorization: `Bearer ${getToken()}` },
    })
      .then((res) => res.json())
      .then((rows) => setAddresses(Array.isArray(rows) ? rows : []));
  }, []);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = await api("/api/profile", { method: "PATCH", body: Object.fromEntries(new FormData(e.currentTarget)) });
    setMessage(res.ok ? "Saved" : res.data?.error);
  }

  async function changeEmail(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = new FormData(e.currentTarget).get("email");
    const res = await api("/api/profile/email", { method: "POST", body: { email } });
    setMessage(res.ok ? "Email changed" : res.data?.error);
  }

  if (!profile) return <p>Loading...</p>;
  return (
    <div className="max-w-md space-y-4">
      <form onSubmit={save} className="card space-y-3">
        <h1 className="text-2xl font-bold">Your profile</h1>
        <p>{profile.email}</p>
        <input name="name" className="input" defaultValue={profile.name} />
        <input name="phone" className="input" defaultValue={profile.phone ?? ""} />
        <button className="btn">Save</button> <span>{message}</span>
      </form>
      <form onSubmit={changeEmail} className="card space-y-3">
        <h2 className="text-lg font-bold">Change email</h2>
        <input name="email" type="email" className="input" placeholder="New email" required />
        <button className="btn">Change email</button>
      </form>
      <div className="card space-y-2">
        <h2 className="text-lg font-bold">Saved addresses</h2>
        {addresses.map((a) => (
          <p key={a.id}>{a.name}, {a.line1}, {a.city} {a.pincode}</p>
        ))}
      </div>
    </div>
  );
}
