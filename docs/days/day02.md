# Day 2 · Git is your undo button (Git & version control)

_Module 1 · Foundations (Days 1–3)_

Check command: `npm run check:day2`

_Small commits, branches, reading what the AI changed, and keeping builds reproducible._

Hook: The AI agent “fixes” one bug and rewrites 40 files. The app stops working. The last commit is from two weeks ago.

| Topic | What it does | Take care of |
|---|---|---|
| Git basics | Saves snapshots of your code so you can go back. | Commit every working state, small and often. |
| Branching strategies | Keeps main always deployable; one branch per change. | Never let an agent push straight to main. |
| Code review | A second look before code is merged. | Review against a checklist, not a feeling. |
| Reading the AI’s diff | Seeing exactly what the AI changed. | Look for deleted checks, new packages, secrets and huge rewrites. |
| Changelogs | A plain list of what changed in each release. | Update it with every release. |
| Semantic versioning | MAJOR.MINOR.PATCH tells people what kind of change it is. | A breaking change means a major version bump. |
| Lockfiles and pinning | Freezes the exact versions of every package. | Commit the lockfile. Never put it in .gitignore. |
| Open-source licenses | The rules for using other people’s code. | Copying GPL code into a closed product is a legal problem. |

Learner prompt:
```
Before you change anything, create a new branch called fix/<issue>. Make the smallest change that fixes <bug>. Don’t touch files outside <folder>, don’t add packages, and don’t remove any validation or auth checks. When you finish, list every file you changed and why, so I can review the diff.
```
Lab steps:
- Break it: apply the provided “AI patch”. It fixes a bug, quietly deletes an auth check and adds an unknown package.
- Fix it: work on a branch, open a pull request, review the diff with the checklist, revert the bad parts, tag v1.1.0 with a CHANGELOG entry.
- Check it: npm run check:day2.

**Check passes when:** Auth check restored (endpoint returns 401 again), version tag and changelog present, lockfile committed.

Review questions (yes/no, shown in the day page):
- Did the AI work on a new branch, not main?
- Does the diff remove any login or permission check? (should be No)
- Did package.json get a package you didn’t ask for? (should be No)
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 3 · Debug like an engineer (Debugging)

**More prompts for this day** are in [PROMPTS.md](../../PROMPTS.md).

---

## Diff review checklist

Use this on every pull request, especially ones an AI wrote:

1. **Scope:** does every changed file belong to the task? Anything outside the folder you named is suspicious.
2. **Deleted checks:** was any `if (!user)`, `requireSeller`, validation or `return ... 401/403` line removed?
3. **New packages:** was anything added to `package.json`? Do you know what it is, and why it's needed?
4. **Secrets:** does the diff add a key, token, password or `.env` file?
5. **Size:** is the diff much bigger than the bug? Huge rewrites hide mistakes.
6. **Tests:** does it still work? Run the app and the check.

## What the check expects

- `PATCH /api/seller/products/1` without login gets **401**.
- A git tag named exactly **`v1.1.0`** (`git tag v1.1.0`, then `git push --tags`).
- `CHANGELOG.md` in the project folder with a heading for **1.1.0**.
- `package-lock.json` is committed and not listed in `.gitignore`.

## Stuck?

**Hint:** `git show --stat HEAD` lists every file the AI touched; `git show HEAD -- <file>` shows each line. Keep the sorting fix, and use `git revert` or edit the files to undo the rest, on your branch, before you merge.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
