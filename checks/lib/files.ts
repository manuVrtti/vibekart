// Checks that read files instead of calling the app: the browser bundle and git history.
import { execSync, spawnSync } from "child_process";
import fs from "fs";
import path from "path";

const ROOT = process.cwd();

// Newest change time of any file in a folder (skips node_modules and build output).
function newestChange(target: string): number {
  if (!fs.existsSync(target)) return 0;
  const stat = fs.statSync(target);
  if (!stat.isDirectory()) return stat.mtimeMs;
  let newest = 0;
  for (const entry of fs.readdirSync(target)) {
    if (["node_modules", ".next", "generated"].includes(entry)) continue;
    newest = Math.max(newest, newestChange(path.join(target, entry)));
  }
  return newest;
}

// Builds the app if the code changed since the last build. Returns false if the build failed.
export function ensureFreshBuild() {
  const buildId = path.join(ROOT, ".next", "BUILD_ID");
  const builtAt = fs.existsSync(buildId) ? fs.statSync(buildId).mtimeMs : 0;
  const sources = ["src", "public", "next.config.ts", ".env", ".env.local", "package.json"];
  const changedAt = Math.max(...sources.map((s) => newestChange(path.join(ROOT, s))));
  if (builtAt > changedAt) return true;

  console.log("      Building the app to look at the files sent to browsers (about a minute)...");
  const result = spawnSync("npm", ["run", "build"], { cwd: ROOT, shell: true, encoding: "utf8" });
  return result.status === 0;
}

// All JavaScript files that browsers download.
export function browserFiles() {
  const dir = path.join(ROOT, ".next", "static");
  const files: string[] = [];
  const walk = (d: string) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".js")) files.push(full);
    }
  };
  if (fs.existsSync(dir)) walk(dir);
  return files;
}

export function git(args: string) {
  return execSync(`git ${args}`, { cwd: ROOT, encoding: "utf8", maxBuffer: 200 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
}

export function isGitRepo() {
  try {
    git("rev-parse --is-inside-work-tree");
    return true;
  } catch {
    return false;
  }
}

// Every line ever added in any commit on any branch.
export function fullGitHistory() {
  return git("log -p --all --no-color --no-ext-diff");
}

export function readRepoFile(name: string) {
  const full = path.join(ROOT, name);
  return fs.existsSync(full) ? fs.readFileSync(full, "utf8") : null;
}

// Markdown headings (lines starting with #), lowercased.
export function headings(markdown: string) {
  return markdown
    .split(/\r?\n/)
    .filter((line) => line.startsWith("#"))
    .map((line) => line.replace(/^#+\s*/, "").trim().toLowerCase());
}
