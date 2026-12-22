// The launch-readiness score: automatic items passed ÷ automatic items × 100. MANUAL and BONUS items never count.
// Each full run is saved to .vibekart/score-history.json (not committed).
import fs from "fs";
import path from "path";
import type { ItemResult } from "./runner";

const HISTORY = path.join(process.cwd(), ".vibekart", "score-history.json");

export type ScoreEntry = { date: string; score: number; passed: number; total: number; manualConfirmed: number };

export function computeScore(results: ItemResult[]): ScoreEntry {
  const auto = results.filter((r) => !r.manual && !r.bonus);
  const passed = auto.filter((r) => r.pass).length;
  return {
    date: new Date().toISOString(),
    score: auto.length ? Math.round((passed / auto.length) * 100) : 0,
    passed,
    total: auto.length,
    manualConfirmed: results.filter((r) => r.manual && r.pass).length,
  };
}

export function readHistory(): ScoreEntry[] {
  try {
    return JSON.parse(fs.readFileSync(HISTORY, "utf8"));
  } catch {
    return [];
  }
}

export function saveScore(entry: ScoreEntry) {
  const history = readHistory();
  history.push(entry);
  fs.mkdirSync(path.dirname(HISTORY), { recursive: true });
  fs.writeFileSync(HISTORY, JSON.stringify(history, null, 2));
  return history;
}
