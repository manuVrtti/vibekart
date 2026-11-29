// npm run check            runs every day's checks and prints your hardening score
// npm run check:dayN       (same file with --day N) runs one day only
import { preflight, runDay, type DayCheck, type ItemResult } from "./lib/runner";
import { computeScore, readHistory, saveScore } from "./lib/score";
import day01 from "./day01";
import day02 from "./day02";
import day03 from "./day03";
import day04 from "./day04";
import day05 from "./day05";
import day06 from "./day06";
import day07 from "./day07";
import day08 from "./day08";
import day09 from "./day09";
import day10 from "./day10";
import day11 from "./day11";
import day12 from "./day12";
import day13 from "./day13";
import day14 from "./day14";
import day15 from "./day15";
import day16 from "./day16";
import day17 from "./day17";
import day18 from "./day18";
import day19 from "./day19";
import day20 from "./day20";

const DAYS: DayCheck[] = [day01, day02, day03, day04, day05, day06, day07, day08, day09, day10, day11, day12, day13, day14, day15, day16, day17, day18, day19, day20];

async function main() {
  const dayArg = process.argv.indexOf("--day");
  const onlyDay = dayArg > -1 ? Number(process.argv[dayArg + 1]) : null;

  await preflight();

  if (onlyDay) {
    const check = DAYS.find((d) => d.day === onlyDay);
    if (!check) {
      console.log(`There is no check for day ${onlyDay} yet.`);
      process.exit(1);
    }
    const results = await runDay(check);
    process.exit(results.every((r) => r.manual || r.pass) ? 0 : 1);
  }

  const results: ItemResult[] = [];
  for (const check of DAYS) results.push(...(await runDay(check)));

  const firstRun = readHistory().length === 0;
  const entry = computeScore(results);
  saveScore(entry);

  console.log(`\x1b[1mHardening score: ${entry.score}/100\x1b[0m  (${entry.passed} of ${entry.total} automatic checks pass)`);
  if (entry.manualConfirmed) console.log(`You also confirmed ${entry.manualConfirmed} MANUAL item(s); they are not part of the score.`);
  console.log(firstRun ? "Baseline score recorded in .vibekart/score-history.json. This is your Day 0 starting point." : "Saved to .vibekart/score-history.json.");
  process.exit(0);
}

main();
