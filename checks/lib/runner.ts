// Runs a day's check items and prints a green tick or red cross for each one.
import readline from "readline/promises";
import { BASE_URL, MOCKS_URL, SAFETY_RULE, assertSafeTarget } from "./target";
import { setClientIp } from "./http";

export type Outcome = { pass: boolean; detail?: string };

export type Item = {
  part?: "A" | "B";
  title: string; // one plain-English line: what was tested
  hint: string; // shown when it fails
  run?: () => Promise<Outcome>; // automatic items
  manual?: string; // MANUAL items: a yes/no question, not counted in the score
  bonus?: boolean; // optional items that need your own domain: shown separately, never counted. No run = skipped.
};

// cleanup runs after the last item, pass or fail (for example to stop a production server the day started).
export type DayCheck = { day: number; title: string; note?: string; items: Item[]; cleanup?: () => Promise<void> };

export type ItemResult = { day: number; title: string; part?: string; manual: boolean; bonus?: boolean; pass: boolean };

const green = (s: string) => `\x1b[32m${s}\x1b[0m`;
const red = (s: string) => `\x1b[31m${s}\x1b[0m`;
const grey = (s: string) => `\x1b[90m${s}\x1b[0m`;
const bold = (s: string) => `\x1b[1m${s}\x1b[0m`;

export const pass = (detail?: string): Outcome => ({ pass: true, detail });
export const fail = (detail?: string): Outcome => ({ pass: false, detail });

async function isUp(url: string) {
  try {
    await fetch(url, { signal: AbortSignal.timeout(5000) });
    return true;
  } catch {
    return false;
  }
}

// Makes sure the app (and, after Day 0, the mocks) are running before any check starts.
export async function preflight(needMocks = true) {
  assertSafeTarget();
  console.log(grey(SAFETY_RULE));
  console.log(grey(`Testing ${BASE_URL}\n`));
  const problems = [];
  if (!(await isUp(BASE_URL))) problems.push(`The app is not answering at ${BASE_URL}. Start it with: npm run dev`);
  if (needMocks && !(await isUp(`${MOCKS_URL}/console`))) problems.push(`The mock services are not running. Start them with: npm run mocks`);
  if (problems.length) {
    problems.forEach((p) => console.log(red("✘ " + p)));
    console.log("\nStart what is missing in its own terminal, then run the check again.");
    process.exit(1);
  }
}

async function ask(question: string) {
  if (!process.stdin.isTTY) return null;
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`      ${question} (y/n) `);
  rl.close();
  return /^y/i.test(answer.trim());
}

export async function runDay(check: DayCheck): Promise<ItemResult[]> {
  const doc = `docs/days/day${String(check.day).padStart(2, "0")}.md`;
  console.log(bold(`Day ${check.day} · ${check.title}`));
  if (check.note) console.log(grey(check.note));
  setClientIp(`198.51.100.${check.day + 10}`);

  const results: ItemResult[] = [];
  for (const item of check.items) {
    const label = (item.part ? `Part ${item.part} · ` : "") + item.title;
    if (item.bonus && !item.run) {
      console.log(`  ${grey("★")} ${label} ${grey("(BONUS, optional, not scored)")}`);
      console.log(grey(`      ${item.hint}`));
      results.push({ day: check.day, title: item.title, part: item.part, manual: false, bonus: true, pass: false });
      continue;
    }
    if (item.manual) {
      console.log(`  ${grey("?")} ${label} ${grey("(MANUAL, not scored)")}`);
      const answer = await ask(item.manual);
      if (answer === null) console.log(grey(`      Ask yourself: ${item.manual}`));
      results.push({ day: check.day, title: item.title, part: item.part, manual: true, pass: answer === true });
      continue;
    }

    let outcome: Outcome;
    try {
      outcome = await item.run!();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      outcome = fail(message.includes("fetch failed") ? "Could not reach the app. Is npm run dev still running?" : message);
    }
    if (item.bonus) {
      console.log(`  ${outcome.pass ? green("★") : grey("★")} ${label} ${grey(outcome.pass ? "(BONUS done)" : "(BONUS, optional, not scored)")}`);
      if (!outcome.pass) console.log(grey(`      ${outcome.detail ?? ""} ${item.hint}`));
    } else if (outcome.pass) {
      console.log(`  ${green("✔")} ${label}`);
    } else {
      console.log(`  ${red("✘")} ${label}`);
      if (outcome.detail) console.log(`      ${outcome.detail}`);
      console.log(`      Hint: ${item.hint}`);
      console.log(grey(`      Read: ${doc}`));
    }
    results.push({ day: check.day, title: item.title, part: item.part, manual: false, bonus: item.bonus, pass: outcome.pass });
  }

  await check.cleanup?.().catch(() => {});

  const auto = results.filter((r) => !r.manual && !r.bonus);
  const passed = auto.filter((r) => r.pass).length;
  const summary = `  ${passed} of ${auto.length} passed`;
  console.log((passed === auto.length ? green(summary) : red(summary)) + "\n");
  return results;
}
