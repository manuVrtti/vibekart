// Day 2 · Git is your undo button (Git & version control)
// Check passes when: Auth check restored (endpoint returns 401 again), version tag and changelog
// present, lockfile committed.
import { fail, pass, type DayCheck } from "./lib/runner";
import { request } from "./lib/http";
import { git, isGitRepo, readRepoFile } from "./lib/files";

const check: DayCheck = {
  day: 2,
  title: "Git is your undo button",
  items: [
    {
      title: "Auth check is in place: editing a seller product without login gets 401",
      hint: "The AI patch deleted the requireSeller() check in src/app/api/seller/products/[id]/route.ts. Put it back.",
      async run() {
        // An empty body, so nothing changes even if the check is missing.
        const reply = await request("/api/seller/products/1", { method: "PATCH", body: {} });
        return reply.status === 401 ? pass() : fail(`Got status ${reply.status}.`);
      },
    },
    {
      title: "Release is tagged v1.1.0",
      hint: "Tag the release: git tag v1.1.0  (then git push --tags).",
      async run() {
        if (!isGitRepo()) return fail("This folder is not a git repository.");
        return git("tag --list v1.1.0").trim() === "v1.1.0" ? pass() : fail("No tag called v1.1.0.");
      },
    },
    {
      title: "CHANGELOG.md has an entry for 1.1.0",
      hint: "Add a \"## 1.1.0\" section to CHANGELOG.md that says what changed in this release.",
      async run() {
        const changelog = readRepoFile("CHANGELOG.md");
        if (!changelog) return fail("There is no CHANGELOG.md in the project folder.");
        return /^#+.*\b1\.1\.0\b/m.test(changelog) ? pass() : fail("CHANGELOG.md has no 1.1.0 heading.");
      },
    },
    {
      title: "The lockfile (package-lock.json) is committed and not ignored",
      hint: "Commit package-lock.json and make sure .gitignore does not list it.",
      async run() {
        if (!isGitRepo()) return fail("This folder is not a git repository.");
        const tracked = git("ls-files package-lock.json").trim() === "package-lock.json";
        let ignored = true;
        try {
          git("check-ignore -q --no-index package-lock.json");
        } catch {
          ignored = false;
        }
        if (!tracked) return fail("package-lock.json is not committed.");
        return ignored ? fail(".gitignore lists package-lock.json.") : pass();
      },
    },
  ],
};

export default check;
