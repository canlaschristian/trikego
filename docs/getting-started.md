# Getting started

Set-up of machine, repository and coding agent, and how one session runs. It replaces the original getting-started guide, which stays on the owner's computer (Q11 in [section 1 of the spec](spec.md#1-questions-only-the-owner-can-answer)). All commands are for **Git Bash**; in Windows PowerShell several of them fail.

## 1. Prepare the machine

| Tool | Needed | Check |
|---|---|---|
| Docker Desktop with WSL 2 | from M1 on | `docker run --rm hello-world` |
| .NET SDK | 10.0.x | `dotnet --list-sdks` |
| Node | 26 | `node --version` |
| Git with Git Bash | 2.56.1 or newer | `git --version` |
| GitHub CLI, signed in | any current | `gh auth status` |
| Claude Code | any current | `claude --version` |

For Docker: run `wsl --install --no-distribution` in a PowerShell window opened as administrator (without the option an Ubuntu comes along that Docker does not need). Choose "Restart", not "Shut down", which can leave parts of Windows running. Install Docker Desktop and start it from the Start menu, now and every time, never from inside the Claude app: what is started there may keep its data where only that app sees them. Then close the app and open it again, so that it knows the command `docker`, and run the check. For Git: close the Claude app and install [this build of 2.56.1](https://github.com/git-for-windows/git/releases/tag/v2.56.1.windows.1), which was tried with it; older versions have known security holes. `git update-git-for-windows` is shorter, but it takes the newest build unseen and closes every Git Bash, also those of the app. `dotnet-ef` is not installed globally; it comes with the repository from M1 on.

Without Docker you can still work on the price function, ride states and stops file, and let GitHub's machines run the container tests.

## 2. Create the repository

In the project folder that already holds `docs/`:

```bash
git init -b main
git config user.name "<name that everybody may see>"
git config user.email "<your GitHub noreply address>"
dotnet new gitignore
printf '\nnode_modules/\ndist/\n.angular/\n.env\n.env.*\nappsettings.Production.json\n.claude/settings.local.json\n.claude/worktrees/\ntests/e2e/test-results/\ntests/e2e/playwright-report/\n*.zip\ndocs/audit/\ndocs/archive/\n' >> .gitignore
printf '* text=auto eol=lf\n' > .gitattributes
printf '.git\n**/bin\n**/obj\n**/node_modules\n**/dist\n**/.angular\n**/.env*\n**/appsettings.Production.json\n' > .dockerignore
```

The noreply address is under GitHub, Settings, Emails. Tick "Keep my email addresses private" there, or every merge on GitHub can publish your real address, and that is hard to undo. Also tick "Block command line pushes that expose my email": GitHub then refuses a push whose commits carry your real address. Name and address are set for this folder only; set both again in any other clone before you commit there.

The last two entries of the ignore list keep the audit and the original documents out of the public repository (Q11). Git does not back them up then, so keep a copy, but outside this folder: the ignore list does not cover a copy with another name. Now add a `LICENSE` file with the MIT licence (Q11): run `gh repo license view MIT > LICENSE`, then replace `[year]` and `[fullname]` in its third line. The name is your choice. It becomes public, and so does the one that `git config user.name` shows, because every commit carries it. Your GitHub user name stays visible in any case: in the noreply address and in the web address of the repository. Also add the files of step 3. Then:

```bash
git add -A
git status                      # read the list before you commit
git commit -m "docs: plan, specification and agent set-up"
git log -1 --format='%an <%ae>' # name and address that everybody will see
```

Stop here and read the answer: 13 files, nothing from `docs/audit` or `docs/archive`, your noreply address, and a name that may be public. If something is wrong, repair it (name and address with `git config`, the name also in `LICENSE`), run `git rm -r -q --cached . && git add -A && git commit --amend --no-edit --reset-author`, then the `git log` line again, and read both answers. The `git rm` part deletes nothing on your disk; without it, a file that you only put on the ignore list stays in the commit. The next command makes all of it public at once, and copies that others make cannot be called back:

```bash
gh repo create trikego --public --source . --push
```

On GitHub, under Settings, Rules, Rulesets, add a branch ruleset for `main`, set to **Active** (GitHub starts with Disabled), with an **empty bypass list**: restrict deletions, block force pushes, require a pull request (with 0 approvals, because nobody can approve their own). Allow only merge commits, so that the red tests stay visible in the history. After M1 also require the checks `tests` and `stack`. On GitHub's free plan this works only for public repositories. Also switch on Dependabot alerts in the security settings; they report known holes in the npm packages. For e-mails about them choose Watch, Custom, Security alerts on the page of the repository, and check in your notification settings that "Email" is selected for watched repositories. After M1 also switch on "Automatic dependency submission", in the same security settings under "Dependency graph". GitHub does not read the versions of the server's packages from `Directory.Packages.props`; this switch starts a job that lists them. The job runs only because `.github/dependabot.yml` names `nuget`. `dotnet restore` warns of the same holes, with NU1901 to NU1904. None of this covers the database image; M10a looks at its tag again. Then try the rule once. Type the second line yourself, because Claude Code may not:

```bash
git fetch
git push --force origin "$(git commit-tree 'origin/main^{tree}' -m 'try the rule')":main
```

GitHub itself must refuse it: "GH013: Repository rule violations". The commit in this line has the same files as `main` and belongs to no branch, so nothing changes on your computer. If GitHub accepts it, the rule is missing: `git push --force origin main` brings the old state back, then repair the rule.

## 3. Set up the coding agent

Always start Claude Code in the repository root. It looks for its settings in the folder where it was started.

**`CLAUDE.md`**

```markdown
# TrikeGo

Ride-hailing demo for tricycles. Portfolio project, invented data only.
.NET 10 MVC controllers, EF Core, PostgreSQL/PostGIS, SignalR, Angular 22.

## Where to look
- docs/spec.md: every rule, number, route and page. It wins over every other file.
- docs/milestones.md: the current entry with its tasks and acceptance points.
- docs/implementation-plan.md: structure, booking, loop, tests.
- This repository is public, docs/archive and docs/audit are private. Take no rules from them, and
  put nothing from them into other files, commit messages or pull requests.

## Commands
- Everything: `docker compose up --build`, then http://localhost:8080
- Database only: `docker compose up -d --wait db` (127.0.0.1:15432)
- Server: `dotnet watch --project src/TrikeGo.Api` (port 5080), only after `docker compose stop app`
- Client: `npm start` in client (port 4200, passes /api and /hubs on)
- Tests: `dotnet test`; `npm test` in client; `npx playwright test` in tests/e2e (needs the stack)
- Checks of the whole stack: `bash tests/stack/check.sh` (starts over with an empty database)
- Migration: `dotnet ef migrations add <Name> -p src/TrikeGo.Infrastructure -s src/TrikeGo.Api`
- Start over: `docker compose down -v`, also after every branch switch

## Rules
- Work on a branch: main takes only pull requests. Never change that rule on GitHub unasked.
- The owner allows all pull requests and all merges into main: commit, push the branch, open and
  merge without asking again. Continue every new entry in a new chat.
- A new rule, number, route or page goes into docs/spec.md first, then into a test, then into code.
- Test names carry the rule number, or entry and point (M1-5) where no rule fits.
  Never change a test to make it pass; stop and ask.
- Domain references no package. Application references EF Core and NetTopologySuite, no provider.
- Controllers are thin: read the request, call one handler, return the result.
- Use DbContext directly. No generic repository, no mediator, no hand-made singleton.
- Two unique indexes and the row version on rides prevent double booking. Never work around them.
- Stored price parts are never recalculated. The client never calculates a price.
- Time only from TimeProvider, passed into queries as a parameter. Never DateTime.UtcNow.
- Only the background loop writes legs and points; going online sets the stop.
- Every query for a ride filters by the signed-in person. Strangers get 404.
- Never edit a migration that is on main.
- Client: standalone components, signals, inject(). Map, hub and timer callbacks write to signals.
  One component imports Leaflet 1.9.4. Own marker icons. Names on the map are text, never HTML.
- The map stands in the frame of the app; pages only tell it what to show.
- Colours, fonts and durations only by their name in client/src/theme.css, never as a value.
- Tests in the browser and in the client find things by role, label or text, never by class.
- Add no package, service or pattern that the current entry does not name, not even if an
  installed skill suggests it. Ask first.
- The owner writes docs/adr. Never draft or edit a record there.

## Current entry
M1 One command
```

**`.claude/settings.json`**

```json
{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",
  "env": { "CLAUDE_CODE_USE_POWERSHELL_TOOL": "0" },
  "permissions": {
    "allow": [
      "Bash(dotnet build:*)", "Bash(dotnet test:*)", "Bash(dotnet ef:*)",
      "Bash(docker compose:*)", "Bash(npm run:*)", "Bash(npm test:*)",
      "Bash(npx playwright test:*)",
      "Bash(git status:*)", "Bash(git diff:*)", "Bash(git log:*)"
    ],
    "deny": [
      "Read(./.env)", "Read(./**/appsettings.Production.json)",
      "Bash(git push --force:*)", "Bash(git push -f:*)", "Bash(git reset --hard:*)"
    ]
  }
}
```

These rules compare text. They stop accidents, not every spelling of a command. What protects `main` is the ruleset on GitHub, as long as it is switched on. The agent works with your login and could switch it off, so let it change settings on GitHub only after your yes. The list `allow` only saves you questions. Add it by hand if you want it: the agent should not widen its own permissions.

**`.claude/commands/milestone-start.md`**

```markdown
Read docs/spec.md and docs/implementation-plan.md completely, then entry $ARGUMENTS in docs/milestones.md.
Do NOT write code yet. Instead:
1. Print the points under "Accepted when" as a checklist and name the test that will prove each one.
2. Ask me every question in docs/spec.md, section 1, that this entry needs and that has no answer yet.
   Write my answers there. Where an answer differs from the default, change the rules, then the tasks
   and acceptance points in docs/milestones.md that rest on the default, and print the points again.
   For M3b also ask for the sign-off in section 7.
3. List what docs/spec.md still lacks for this entry: rules, numbers, routes, fields,
   page states with heading, large figure and main button.
4. List every file you expect to create or change, and every new package.
5. Stop and wait for my approval.
```

**`.claude/commands/milestone-check.md`** (not `verify` or `simplify`: Claude Code runs commands with these names before every commit)

```markdown
Check the current entry (see CLAUDE.md). Change nothing.
1. Stop a running `dotnet watch`. Run the server tests, the client tests and the production build of the client.
2. Run `docker compose down -v` and `docker compose up --build -d`, wait for /health, run the browser tests.
3. Walk through the new pages once with the browser tool, at both sizes of LOOK-1. Do not drag or
   zoom the map while doing so: the tile rules forbid programs that do.
4. Report each point under "Accepted when" as MET or NOT MET, with the test name or what you saw.
5. List every difference between docs/spec.md and the code.
```

**`.claude/commands/close.md`**

```markdown
Close the current entry.
1. If anything is red or NOT MET, stop and say so. Exceptions: points left for the second half of an
   L entry, and points that only a run on GitHub or the owner's note in the pull request can prove.
   List these and leave their boxes open. Tick the second kind in the same pull request once the
   proof is there, before the merge: `main` takes no later push.
2. Show `git status --short -uall` and `git diff --stat main`.
3. Update status and boxes in docs/milestones.md, and "Current entry" in CLAUDE.md.
4. Draft the commit message and the pull request text: what changed, each acceptance point with its
   proof, what I must try by hand.
5. Do not commit, push or merge before I say so.
```

**Browser tool** (uses the installed Chrome): `claude mcp add playwright -- npx @playwright/mcp@0.0.88`

## 4. One session, step by step

One entry, or one half of an L entry, per session. For a half, write and check only the tests its tasks can meet; the rest stays open, the status is Partially Complete, and the tag waits for the second half.

1. **Branch.** `git switch main && git pull && git switch -c feat/m4a-one-winner && docker compose down -v`. Branch and tag names must differ (`feat/m4a-...` and `m4a-...`), or pushing fails. Start a new Claude Code session.
2. **Plan.** `/milestone-start M4a`. Read the file list before you approve it.
3. **Tests first.** Prompt: *"Add what the spec lacks. Then write only the tests for the acceptance points of M4a, plus empty signatures that throw NotImplementedException, so that everything compiles. Take expected values from docs/spec.md, not from code you plan to write. Show me that every new test fails, and why. If one passes at once, show that it fails without the line it guards."* Compare the expected values with the spec yourself. Commit as `test(M4a): acceptance, red`.
4. **Implement.** Prompt: *"Make these tests pass. Do not change them. If a test looks wrong, stop and tell me."*
5. **Check.** `/milestone-check`
6. **Close.** `/close`, then commit, push and open the pull request. Read the whole diff. Try by hand what the entry asks of the owner and note it in the pull request. Tick the boxes that waited for a run on GitHub or for your note now, in the same pull request; after the merge that would need another one. When both checks are green, merge with a **merge commit**, so that the red tests stay visible in the history.
7. **Tag.** When the run on `main` is green: `git switch main && git pull && git tag -a m4a-one-winner -m "M4a" && git push origin m4a-one-winner`.

Step 3 is the most important one. If tests and code are written together, green tests only prove that the tests match the code.

## 5. When something goes wrong

| What happens | What to do |
|---|---|
| The session went wrong | Give it up: `git add -A && git commit --allow-empty -m abandoned && git switch main && git branch -D <branch> && docker compose down -v`. If the branch was pushed, delete it on GitHub too. Committing first matters: files that were never committed would stay in the folder, and a leftover migration would run at the next start |
| A merged entry is bad | On a new branch: `git revert -m 1 <merge commit>`, pull request as usual. Never reset `main` |
| The app does not start after a branch switch | The database still has the other branch's tables: `docker compose down -v` |
| Tests pass, the app is broken | The tests were written from the code. Write them again from the spec in a new session |
| The agent softens a test | `git checkout -- tests/ 'client/*.spec.ts'`, then ask why the test fails before anything else is changed |
| The session grows beyond its entry | Close what is green, stop, start a new session with one entry |
| Two migrations conflict | Delete your own unmerged migration and create it again. Never touch one that is on `main` |
| A push to `main` is refused (GH013) | That is the rule at work, so leave it on. Take your commits to a branch: `git switch -c <branch> && git push -u origin <branch>`, and open a pull request. Then put your own `main` back: `git branch -f main origin/main` |
| Something private is on `main` | First make it worthless: change the password, revoke the key. A revert is not enough, because the old commit stays readable. To rewrite the history, the owner switches the rule off for one push and on again right after. Even then the old commit can still be opened on GitHub by its id and through pull requests, and copies that others have made remain |
| Port 8080 is taken | `APP_PORT=8081 docker compose up --build` |
