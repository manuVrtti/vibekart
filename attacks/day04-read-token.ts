// Day 4 · Break it: see where the login token lives, and that it never expires.
// Usage: npm run attack:day04-read-token
import { decodeJwt } from "jose";
import { start } from "./lib";
import { request } from "../checks/lib/http";

async function main() {
  start("Day 4 · Reading the login token");
  const reply = await request("/api/auth/login", { method: "POST", body: { email: "usera@vibekart.test", password: "UserA@123" } });
  const token = reply.json?.token;
  if (!token) {
    console.log("Login no longer hands the token to the page. The cookie is HttpOnly now, so scripts can't read it.");
    process.exit(0);
  }
  console.log("Login handed this token to the page, which saves it in localStorage and a normal cookie:");
  console.log(`   ${token.slice(0, 60)}...\n`);
  const claims = decodeJwt(token);
  console.log("What's inside (anyone can decode it; it is signed, not secret):", claims);
  console.log(claims.exp ? `It expires at ${new Date(claims.exp * 1000).toISOString()}.` : "There is no 'exp': this token works forever.\n");
  console.log("Try it in the browser: log in, open DevTools > Console and type:");
  console.log("   localStorage.getItem('token')      or      document.cookie");
  console.log("Any script on the page (an ad, a library, an XSS payload) can do the same and send it anywhere.");
  process.exit(0);
}

main();
