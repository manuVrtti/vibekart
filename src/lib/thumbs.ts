// Makes a small thumbnail next to every uploaded product image.
import { exec } from "child_process";
import path from "path";
import { STORAGE_DIR } from "./storage";

export function makeThumbnail(filePath: string) {
  const full = path.join(STORAGE_DIR, "public", filePath);
  return new Promise<void>((resolve) => {
    exec(`node scripts/thumb.mjs "${full}"`, () => resolve());
  });
}
