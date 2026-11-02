"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, clearLogin, getSavedUser } from "@/lib/api-client";

export default function Header() {
  const [user, setUser] = useState<ReturnType<typeof getSavedUser>>(null);
  useEffect(() => setUser(getSavedUser()), []);

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    clearLogin();
    window.location.href = "/";
  }

  return (
    <header className="bg-white shadow-sm">
      <nav className="mx-auto flex max-w-6xl items-center gap-4 p-4">
        <Link href="/" className="text-xl font-bold text-indigo-600">VibeKart</Link>
        <Link href="/products">Products</Link>
        <Link href="/search">Search</Link>
        <Link href="/assistant">Assistant</Link>
        <div className="ml-auto flex items-center gap-4">
          {user?.role === "seller" && <Link href="/seller">Seller</Link>}
          {user?.role === "admin" && <Link href="/admin">Admin</Link>}
          <Link href="/cart">Cart</Link>
          {user ? (
            <>
              <Link href="/orders">Orders</Link>
              <Link href="/profile">{user.name}</Link>
              <button onClick={logout}>Logout</button>
            </>
          ) : (
            <Link href="/login">Login</Link>
          )}
        </div>
      </nav>
    </header>
  );
}
