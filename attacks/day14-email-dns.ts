// Day 14 · Look up a domain's email records: SPF, DKIM and DMARC. Without them, Gmail and Yahoo send
// your OTPs to spam (or drop them). This only reads public DNS.
// Usage: npm run attack:day14-email-dns -- yourdomain.com   (or set EMAIL_DOMAIN in .env.local)
import dns from "dns/promises";
import { start } from "./lib";

async function txt(name: string) {
  return (await dns.resolveTxt(name).catch(() => [])).map((r) => r.join(""));
}

async function main() {
  start("Day 14 · Email DNS records");
  const domain = process.argv[2] || process.env.EMAIL_DOMAIN;
  if (!domain) {
    console.log("Give a domain: npm run attack:day14-email-dns -- yourdomain.com");
    process.exit(0);
  }
  const selector = process.env.EMAIL_DKIM_SELECTOR || "resend";
  const spf = (await txt(domain)).filter((r) => r.startsWith("v=spf1"));
  const dkim = (await txt(`${selector}._domainkey.${domain}`)).filter((r) => r.includes("p="));
  const dmarc = (await txt(`_dmarc.${domain}`)).filter((r) => r.startsWith("v=DMARC1"));
  console.log(`SPF   (${domain}): ${spf[0] ?? "MISSING"}`);
  console.log(`DKIM  (${selector}._domainkey.${domain}): ${dkim[0] ? dkim[0].slice(0, 60) + "..." : "MISSING"}`);
  console.log(`DMARC (_dmarc.${domain}): ${dmarc[0] ?? "MISSING"}`);
  process.exit(0);
}

main();
