"use client";
import { useEffect } from "react";
import { saveLogin } from "@/lib/api-client";

// Last step of Google and GitHub login: remember who logged in, then go to the home page.
export default function LoginDonePage() {
  useEffect(() => {
    fetch("/api/auth/me").then(async (res) => {
      if (!res.ok) return window.location.replace("/login");
      const token = document.cookie.match(/vk_token=([^;]+)/)?.[1] ?? "";
      saveLogin(token, await res.json());
      window.location.replace("/");
    });
  }, []);
  return <p>Logging you in...</p>;
}
