"use client";
import { useEffect, useState } from "react";
import _ from "lodash";

const BANNERS = [
  { src: "/banners/festive-sale.png", href: "/products?category=fashion" },
  { src: "/banners/new-phones.png", href: "/products?category=phones" },
  { src: "/banners/home-essentials.png", href: "/products?category=home" },
];

// Rotating banner at the top of the home page. Shows a new banner every 5 seconds.
export default function HeroBanner() {
  const [banners] = useState(() => _.shuffle(BANNERS));
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % banners.length), 5000);
    return () => clearInterval(timer);
  }, [banners.length]);

  return (
    <div className="relative mb-6 overflow-hidden rounded-lg">
      {banners.map((b, i) => (
        <a key={b.src} href={b.href} className={i === index ? "block" : "hidden"}>
          <img src={b.src} className="h-56 w-full object-cover md:h-80" />
        </a>
      ))}
      <div className="absolute bottom-2 right-2 flex gap-1">
        {banners.map((b, i) => (
          <button key={b.src} onClick={() => setIndex(i)} className={`h-2 w-2 rounded-full ${i === index ? "bg-white" : "bg-white/50"}`} />
        ))}
      </div>
    </div>
  );
}
