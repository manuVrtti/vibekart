// File storage. Each "bucket" is a folder on disk: storage/public and storage/private.
import fs from "fs/promises";
import path from "path";

export const STORAGE_DIR = process.env.STORAGE_DIR || path.join(process.cwd(), "storage");

export async function saveFile(bucket: string, filePath: string, data: Buffer) {
  const full = path.join(STORAGE_DIR, bucket, filePath);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, data);
  return full;
}

export async function readFile(bucket: string, filePath: string) {
  return fs.readFile(path.join(STORAGE_DIR, bucket, filePath));
}

export async function listFiles(bucket: string) {
  const dir = path.join(STORAGE_DIR, bucket);
  try {
    const entries = await fs.readdir(dir, { recursive: true, withFileTypes: true });
    return entries
      .filter((e) => e.isFile())
      .map((e) => path.relative(dir, path.join(e.parentPath, e.name)).split(path.sep).join("/"));
  } catch {
    return [];
  }
}

export function publicUrl(filePath: string) {
  return `/api/storage/public/${filePath}`;
}
