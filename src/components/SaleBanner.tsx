"use client";
import { useEffect, useState } from "react";
import moment from "moment";
import "moment/min/locales";

type Sale = { name: string; startsAt: string; live: boolean };

export default function SaleBanner() {
  const [sale, setSale] = useState<Sale | null>(null);
  useEffect(() => {
    fetch("/api/sale").then((r) => r.json()).then((d) => setSale(d.sale));
  }, []);
  if (!sale) return null;

  const starts = moment(sale.startsAt).locale("en-in").utcOffset("+05:30");
  return (
    <div className="mb-4 rounded bg-amber-100 p-3 text-amber-900">
      {sale.live ? `🔥 ${sale.name} is live now!` : `⏰ ${sale.name} starts ${starts.fromNow()} (${starts.format("D MMM, h:mm a")} IST)`}
    </div>
  );
}
