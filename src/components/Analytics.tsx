"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Page-view analytics: tells our analytics tool which pages people visit.
export default function Analytics() {
  const pathname = usePathname();
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_ANALYTICS_URL;
    if (!url) return;
    const visit = { page: pathname, referrer: document.referrer, screen: `${screen.width}x${screen.height}`, at: new Date().toISOString() };
    fetch(url, { method: "POST", body: JSON.stringify(visit), keepalive: true }).catch(() => {});
  }, [pathname]);
  return null;
}
