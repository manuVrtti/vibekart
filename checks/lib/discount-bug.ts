// The Day 19 "Friday evening" bug: applyPercent in src/lib/money.ts returns 0, so every order is free.
// Used by npm run attack:day19-discount-bug and by check:day19 (which always puts the file back).
import fs from "fs";

export const MONEY_FILE = "src/lib/money.ts";
const MARK = "/* planted discount bug */";

// Returns the file's text with applyPercent's body replaced, or null if applyPercent isn't there.
export function withBug(source: string) {
  const start = source.search(/export\s+function\s+applyPercent\s*\(/);
  if (start < 0) return null;
  const open = source.indexOf("{", source.indexOf(")", start));
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "{") depth++;
    if (source[i] === "}" && --depth === 0) {
      return source.slice(0, open) + `{ ${MARK} return 0; }` + source.slice(i + 1);
    }
  }
  return null;
}

export const isPlanted = () => fs.readFileSync(MONEY_FILE, "utf8").includes(MARK);
