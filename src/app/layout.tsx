import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Analytics from "@/components/Analytics";
import "./globals.css";

export const metadata: Metadata = { title: "VibeKart" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Analytics />
        <Header />
        <main className="mx-auto max-w-6xl p-4">{children}</main>
        <footer className="mx-auto max-w-6xl p-4 text-sm text-gray-500">
          <Link href="/privacy">Privacy</Link> · <Link href="/contact">Contact us</Link>
        </footer>
      </body>
    </html>
  );
}
