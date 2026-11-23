// Makes a small thumbnail next to every uploaded product image.
import { exec } from "child_process";

export function makeThumbnail(filePath: string) {
  return new Promise<void>((resolve) => {
    exec(`node scripts/thumb.mjs storage/public/${filePath}`, () => resolve());
  });
}
