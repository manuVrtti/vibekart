// Usage: node scripts/thumb.mjs <image file>
// Writes <image file>.thumb next to it. (A real shop would resize here; we just copy.)
import fs from "fs";

const file = process.argv[2];
if (file && fs.existsSync(file)) fs.copyFileSync(file, `${file}.thumb`);
