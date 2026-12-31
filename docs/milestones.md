# TrikeGo milestones

This is the only roadmap. Rules and numbers are in the [specification](spec.md), the technical design in the [implementation plan](implementation-plan.md), the way of working in [getting started](getting-started.md).

How far the work is stands in the column "Status" below. This plan replaces the eleven original milestones; where each of them went is in the [review of the original plan](audit/2026-12-27-original-plan-review.md). Codes such as S2, T15 or PLAN 209 point into the [audit](audit/2026-12-27-plan-audit.md), which is not in the public repository (Q11).

**M4d was added after the audit**, when the owner made page design a showpiece (Q10): [reasons, cost and alternatives](audit/2026-12-28-page-design.md). The audit therefore still counts 17 entries, 16 and 21 sessions, and four showpieces. **M3c was added on 2026-12-31**, when the owner decided that visitors can register (Q7).

## Overview

| Entry | Title | Priority | Size | Needs | What can be shown afterwards | Status |
|---|---|---|---|---|---|---|
| [M0](#m0-decide-and-prepare) | Decide and prepare | P0 | M | the owner | - | Verified Complete |
| [M1](#m1-one-command) | One command | P0 | L | M0 (machine and repository only) | One command starts a page | Verified Complete |
| [M2a](#m2a-stops-and-map) | Stops and map | P0 | L | M1, Q2, Q4 | City map with parked trikes | Verified Complete |
| [M2b](#m2b-moving-trikes) | Moving trikes | P0 | M | M2a, Q5 | A city in motion | Partially Complete |
| [M3a](#m3a-sign-in-and-access) | Sign-in and access | P0 | M | M2b, Q6, Q7, Q8 | Sign-in with one click | Partially Complete |
| [M3b](#m3b-see-a-price) | See a price | P0 | M | M3a, Q3, approved examples | Price for any trip | Not Started |
| [M3c](#m3c-accounts-for-visitors) | Accounts for visitors | P1 | M | M3b | A visitor comes back with an account of their own | Not Started |
| [M4a](#m4a-book-a-trike-one-winner) | Book a trike: one winner | P0 | L | M3b | The race test | Not Started |
| [M4b](#m4b-the-ride-runs) | The ride runs | P0 | L | M4a, Q9 | A ride as plain text | Not Started |
| [M4c](#m4c-passenger-ride-page) | Passenger ride page | P0 | M | M4b | **First complete ride in the browser** | Not Started |
| [M4d](#m4d-page-design) | Page design | P1 | L | M4c; second half: Q14 | The ride in its finished look, first recording | Not Started |
| [M5](#m5-live-push) | Live push | P1 | M | M4d (first half) | Every step at once | Not Started |
| [M6](#m6-battery-vehicle-choice-cancel) | Battery, vehicle choice, cancel | P1 | L | M5 | **v0.5: all five showpieces for a passenger** | Not Started |
| [M7a](#m7a-a-person-is-asked) | A person is asked | P1 | L | M6 | Offer with countdown | Not Started |
| [M7b](#m7b-a-person-drives) | A person drives | P1 | M | M7a | Both roles, two browsers | Not Started |
| [M8](#m8-collisions-restarts-absent-people) | Collisions, restarts, absent people | P1 | M | M7b | Nothing hangs | Not Started |
| [M9](#m9-release-10) | Release 1.0 | P1 | M | M8, an outsider | **v1.0** | Not Started |
| [M10a](#m10a-private-trial-on-the-internet) | Private trial on the internet | P2 | M | M9, Q13 | - | Not Started |
| [M10b](#m10b-open-to-visitors) | Open to visitors | P2 | L | M10a, test request of M7b | Public link | Not Started |

The entries follow one after the other: M0 > M1 > M2a > M2b > M3a > M3b > M3c > M4a > M4b > M4c > M4d > M5 > M6 (v0.5) > M7a > M7b > M8 > M9 (v1.0) > M10a > M10b.

- **Before the MVP:** M0 to M9. **Before a public site:** M10a and M10b, both optional. **After v1.0:** the [list at the end](#after-v10).
- **Status** is one of Verified Complete, Partially Complete, Not Started, Needs Revision, Blocked. "Verified Complete" is written in the entry's own pull request and counts once that is merged, `main` is green and the tag is set.
- **Priority:** P0 = without it no ride works. P1 = needed for v1.0. P2 = valuable, not needed for v1.0. P3 = later.
- **Size:** S = half a working session with the coding agent, M = one, L = two, XL = must be split. By these sizes M6 is reached after 19 sessions and M9 after 24, without any reserve. That is a judgement, not a promise, so there are no dates.
- An entry of size L names the place where it can be cut into two sessions, each with its own branch and pull request.

## Definition of Done for every entry

1. Every point under "Accepted when" is proven by an automated test. Where it says "the owner", a note in the pull request is the proof. Where it says "tried once", the red runs are, linked or quoted there.
2. **Green** in CI means all of: server tests, client tests, production build, stack start from a fresh checkout, all browser tests so far.
3. The tests were committed first and failed for the right reason. Nobody softened them later.
4. The spec contains every new rule, number, route, field and page state. From M4d on each new or changed page state also has its case in the look test.
5. The README's start command still works as written.
6. The owner has read the diff and can explain it.
7. Status and boxes in this file are updated in the pull request. It is merged with a merge commit, `main` is green, and the tag is set (for example `m4a-one-winner`).

"Done when" in an entry lists only what comes on top.

## Cut order

If time runs short, cut from the top: (1) "my rides", (2) the test-request button, (3) the forced collisions and the driver messages of M8 (the row version from M4a stays), (4) choosing stops on the map, as long as M3b is not built (the list stays). Inside M4d the fade of the panel goes first, then drafts two and three (the owner then says yes or no to the first). Remove what is cut from the spec too, above all from its tables, because tests read them.

**Never cut:** the one-command start, the simulator, the race test, the battery rule with its reason on the page, the live push, the two layouts and the look test with its counter-test, the access test, the two-browser test, the decision records, the README.

If the driver side (M7a, M7b) fails, v0.5 is still a complete passenger version and may be shown alone (Q10).

## Entries

### M0 Decide and prepare

P0 · M · needs the owner · **Verified Complete**

- **Objective:** Everything the start needs from the owner is settled, and the repository is ready for the first line of code.
- **Scope:** In: answers, approval of the spec, Docker, repository, set-up of the coding agent. Not in: application code, choice of stops (M2a).
- **Tasks:**
  1. **Approve** the spec: done on 2026-12-28. The answers it needed first (Q1, Q10, Q11, Q12) are in [section 1](spec.md#1-questions-only-the-owner-can-answer).
  2. **Install** WSL and Docker Desktop (needs administrator rights and a restart), and update the tools for which [getting started, step 1](getting-started.md#1-prepare-the-machine) asks for a newer version.
  3. **Create the repository** as in [getting started, step 2](getting-started.md#2-create-the-repository): ignore files, line endings, licence, noreply address, first commit, public repository, rule for `main`.
  4. **Set up the agent** as in [getting started, step 3](getting-started.md#3-set-up-the-coding-agent): CLAUDE.md, settings, three commands, browser tool.
- **Deliverables:** approved spec, public repository with its first commit, agent files.
- **Tests:** none in code; the points below are checked by hand and noted in the first pull request.
- **Accepted when:**
  - [x] `docker run --rm hello-world` prints its greeting on the development machine.
  - [x] Q1, Q10, Q11 and Q12 have an answer, and the status line of the spec says "approved". The other answers are due with the entry named in their row.
  - [x] `git push --force` to `main` with the owner's own login is refused.
  - [x] The first commit shows the noreply address and contains licence, `.gitignore`, `.gitattributes`, `.dockerignore`, `CLAUDE.md` and `.claude/settings.json`, but nothing from `docs/audit` or `docs/archive` (Q11). "Keep my email addresses private" is ticked on GitHub.
  - [x] `/milestone-start M1` prints the acceptance points of M1 from this file.
- **Done when:** the points above hold. Points 1 to 3, 5 and 7 of the shared definition do not apply yet; the boxes of M0 are ticked in the pull request of M1.
- **Risks:** Docker cannot be installed: container tests can run on GitHub's machines meanwhile, and prices and ride states need only the .NET SDK. The owner changes one of the four answers later: that costs what [section 9 of the report](audit/2026-12-27-plan-audit.md#9-unresolved-decisions) says.

### M1 One command

P0 · L · needs M0 (machine and repository only, no owner's answer) · **Verified Complete**

- **Objective:** A fresh clone starts with one command and shows a page that talks to server and database. CI proves it at every push.
- **Scope:** In: four projects, client, image, compose file, CI, migration at start, health check. Not in: any ride feature, sign-in, browser tests.
- **Tasks:**
  1. **Solution:** `global.json`, central package versions, four projects and two test projects, API created with `--use-controllers`, EF Core with Npgsql and NetTopologySuite, `dotnet-ef` as local tool, first migration that adds the PostGIS extension, Serilog to the console (database commands only from Warning on), ProblemDetails.
  2. **Client:** Angular 22 with Tailwind, its own colours switched off and a few neutral ones named by their job in `client/src/theme.css` (`LOOK-3`); one page that shows the answer of `GET /api/about`; development proxy for `/api` and `/hubs`.
  3. **CI job `tests`:** server tests with containers, client tests, production build, check for missing migrations, time limit. The workflow's token may only read. *(Cut here if one session is not enough.)*
  4. **Image:** one Dockerfile; the API serves the client and does not run as root; unknown page addresses return the page, unknown `/api` and `/hubs` paths and missing files 404 (order of the start-up steps: [implementation plan, section 7](implementation-plan.md#7-rules-that-are-easy-to-break)).
  5. **Compose:** `db` with health check (`pg_isready -h 127.0.0.1`, `start_period: 180s`) and `platform: linux/amd64`; `app` waits for it, migrates, seeds, then listens. Ports only on 127.0.0.1. Database password labelled as throwaway.
  6. **CI job `stack`:** the README's command from a fresh checkout on an empty volume, then the HTTP checks below; container logs kept on failure. Make both jobs required for `main`.
  7. **README:** start command, address, `APP_PORT`, size of the first download, how to stop and start over.
- **Deliverables:** running skeleton, CI with two jobs, README with a start section.
- **Tests:** one test that reads the Domain project file; one container test; one component test; HTTP checks in job `stack`.
- **Accepted when:**
  - [x] In job `stack` the README's command starts the app, and `/health` answers 200 at most 120 seconds after the images are built.
  - [x] After `docker compose stop db`, `/health` answers 503; after `docker compose start db` it answers 200 again without a restart of the app.
  - [x] A made-up page address returns the page with 200; `/api/unknown`, `/hubs/unknown` and `/missing.js` return 404.
  - [x] A second start on the same volume succeeds.
  - [x] Container test: on an empty database all migrations run, and two points about 3 km apart are within 3,100 m and not within 2,900 m (`ST_DWithin` on `geography`).
  - [x] Component test: the page shows the text from the API, and an error with "try again" when the call fails.
  - [x] CI turns red for each of these, tried once on a throwaway branch: a package in Domain, a model change without migration, a failing client test, a broken production build.
  - [x] The app process in the container does not run as root, and `docker compose port app 8080` and `docker compose port db 5432` both print an address on 127.0.0.1.
- **Done when:** both CI jobs are required for `main`.
- **Risks:** Largest set-up entry, therefore the cut after task 3. Windows line endings or local build folders in the image: `.gitattributes` and `.dockerignore` from M0 prevent it.

### M2a Stops and map

P0 · L · needs M1, Q2, Q4 · **Verified Complete**

- **Objective:** The start page shows a real city with twelve stops and the parked trikes. All data that price, battery and search rest on are chosen and checked.
- **Scope:** In: stops, stored routes, vehicles, the frame of all pages, map, first browser test. Not in: movement (M2b), accounts (M3a), the finished look (M4d).
- **Tasks:**
  1. **Stops:** the owner chooses twelve as in `STOP-1`, named after terminals and landmarks.
  2. **Routes:** a script fetches the 132 routes once from the public OSRM server (car profile, full line), at most one a second and with a User-Agent that names the project, moves each stop to the road point the server returns, and stores them with date, source and licence (spec section 8). It never runs in the build or in CI. The README names that licence too.
  3. **Numbers:** set swap level, seeded charges, the stops of the stationed trikes and the short pair; confirm the radius; write all of it into the spec.
  4. **Seed:** twelve trikes with drivers, vehicles and fixed map ids; safe to run twice. *(Cut here if one session is not enough.)*
  5. **Page:** the frame of `LOOK-1` with both layouts, still in neutral colours: one panel with heading, one sentence and, in small print, the answer of `/api/about`; one map that stands outside the pages. Leaflet in one component, own icons, two marker shapes, trikes at one stop side by side, credit and "invented data" above everything else; `GET /api/stops`, `GET /api/map/trikes`; readable without tiles.
  6. **Browser tests:** Playwright in `tests/e2e` against the running stack, as the last step of CI job `stack`; one at a time, no retries, blank tiles, traces kept on failure.
- **Deliverables:** stops and routes file, script, seed, start page, browser test 1 (map), completed numbers in the spec.
- **Tests:** data tests, server tests for the two routes, component test for the error state, browser test 1.
- **Accepted when:**
  - [x] Data test: 12 stops at least 450 m apart, 132 routes; each route starts and ends within 5 m of its stops, and its line is within 5% of the stated length.
  - [x] Data test: every statement under "What M2a must prove about the data" in spec section 8 holds.
  - [x] Browser test at both sizes of `LOOK-1`, not signed in, with blank tiles: panel and map stand as the rule says; twelve stops, ten trikes in two marker shapes (the two stationed at the battery stop side by side), the OpenStreetMap credit and the "invented data" label are visible.
  - [x] The seed run again after position, charge and online state of a trike have changed leaves twelve trikes and changes none of them.
  - [x] Component test: when the trikes cannot be read, the map stays and an error with "try again" appears.
  - [x] The owner has looked at every stop and both long routes on the map and says so in the pull request.
- **Done when:** no number in the spec is marked "set in M2a" any more.
- **Risks:** Routes come from a car profile and may use roads closed to tricycles (S2, D12); only local knowledge finds that. The public tile server may refuse service (S6); the map must stay readable without it.

### M2b Moving trikes

P0 · M · needs M2a, Q5 · **Partially Complete**: ADR 1 is missing

- **Objective:** Trikes drive through the city by themselves, and a stranger sees it within seconds.
- **Scope:** In: background loop with movement, restart, gliding markers, ADR 1. Not in: rides.
- **Tasks:**
  1. **Position:** a function in Domain that turns leg and time into a point on the stored line (`MOVE-2`).
  2. **Loop:** one background service, once a second, one step method that receives the time; starts after the migration; an error in one trike does not stop the others (`MOVE-1`).
  3. **Fleet:** stationed and roaming trikes; next stop from body number and leg count (`MOVE-3`).
  4. **Page:** read every 3 seconds, markers keep their id and glide, "time-lapse x8" is visible.
  5. **ADR 1:** stored routes and trikes moved by the server.
- **Deliverables:** moving fleet, extended browser test 1, ADR 1.
- **Tests:** unit tests for the position, server tests with a fake clock, a simulated day without database.
- **Accepted when:**
  - [x] Browser test: with centre and zoom unchanged, one trike, followed by its id, moves more than 10 m within 30 seconds.
  - [x] Through 120 fake seconds with a restart and a change of leg, no trike moves farther between two steps than demo speed allows.
  - [x] A second server on the same database and the same fake time returns the same positions.
  - [x] Over a simulated day at least three trikes are always driving, and every stop always has a regular trike within the radius.
  - [x] A step that fails for one trike is logged, the other trikes move, and the next step runs.
  - [x] After a stop of two hours the trikes go on from their stored leg without an error (`MOVE-7`).
  - [ ] ADR 1 names the rejected option and the test that proves the choice.
- **Done when:** nothing on top.
- **Risks:** The position table is reused by every later entry. If it cannot hold approach and trip legs, M4b rebuilds it.

### M3a Sign-in and access

P0 · M · needs M2b, Q6, Q7, Q8 · **Partially Complete**: ADR 2 is missing

- **Objective:** Nobody reaches a route that the spec does not open to them, and a visitor is signed in with one click.
- **Scope:** In: accounts, cookie, passenger button, sign-out, the access test. The server also knows the driver role; its buttons follow in M7a, when a person can drive. Not in: registration (M3c), admin.
- **Tasks:**
  1. **Accounts:** ASP.NET Core Identity; seeded accounts of spec section 8, only with `Demo__SeedAccounts`.
  2. **Cookie:** own name, HttpOnly, SameSite=Strict, Secure on HTTPS; 401 and 403 instead of redirects; login, logout, `me`.
  3. **Closed by default:** every route needs sign-in unless the spec says public; page files are served before routing; the page itself is public.
  4. **Access test:** compares all mapped routes with the table in spec section 5 and calls each as nobody, passenger and driver.
  5. **Page:** "Sign in as passenger", name and "sign out", "you are now signed in as ..." when another tab changed the person.
  6. **README:** demo accounts, private window for a second person. **ADR 2:** cookie or JWT.
- **Deliverables:** sign-in, access test, ADR 2.
- **Tests:** server tests; browser test 1 again without a cookie; component test for the changed person.
- **Accepted when:**
  - [x] The access test passes; it turns red for a route without a row and for a row without a route (both tried once).
  - [x] In a fresh browser without a cookie, start page, scripts and a deep link open, and browser test 1 still passes.
  - [x] Sign-in with a wrong password gives 401; the cookie has the properties of task 2; after signing out, `POST /api/auth/logout` gives 401 and `GET /api/auth/me` 204.
  - [x] When `driver1` signs in through the login route in the same browser, the passenger's tab says so.
  - [x] With `Demo__SeedAccounts` off and an empty database, every published account gets 401.
  - [ ] ADR 2 names the rejected option and the test that proves the choice.
- **Done when:** nothing on top.
- **Risks:** The middleware order can lock out the start page; the second point catches it.

### M3b See a price

P0 · M · needs M3a, Q3, the owner's approval of the worked examples · **Not Started**

- **Objective:** A passenger picks two stops and the number of people and sees the server's price with its parts.
- **Scope:** In: tariff as data, price function, estimate, form. Not in: a "Book" button (M4b), vehicle choice (M6).
- **Tasks:**
  1. **Tariff** as one data file; **price function** in Domain on whole metres and decimal pesos (`FARE-1` to `FARE-3`).
  2. **`GET /api/fares/estimate`:** price parts, metres, line; refusals with a code.
  3. **Form `/book`** in the panel: two lists, first and second click on the map, number of people; keyboard order starts with the form.
  4. **Price panel:** parts, "Dagupan time", loading, error with "try again", refresh every minute.
- **Deliverables:** price function, estimate route, booking form without booking.
- **Tests:** unit tests from the worked examples, server tests, component test of the price panel.
- **Accepted when:**
  - [ ] All 14 fares of spec section 7 pass with the computer's clock zone set to UTC; one day fare and one night fare also pass over HTTP on a fake clock.
  - [ ] The same stop twice, an unknown stop, 0 and 5 people give 400 with the code of the spec; a driver gets 403.
  - [ ] Component test: the panel shows the server's amount and parts, loading, an error with "try again", and at night the city time with "+10%".
  - [ ] Component test: signing in as passenger leads to `/book`; list and map click set the same two stops; the third click starts again with the pickup.
- **Done when:** nothing on top.
- **Risks:** The ordinance does not say clearly whether the extra kilometre is per person (Q3). Another answer multiplies the extra kilometres by the number of people: `FARE-1`, its row in section 2 of the spec and the examples change together.

### M3c Accounts for visitors

P1 · M · needs M3b · **Not Started**

- **Objective:** A visitor creates an account of their own and signs in with it again later.
- **Scope:** In: registration for passengers, a form to sign in with name and password. The buttons for the seeded accounts stay. Not in: accounts for drivers (each needs a trike), e-mail, changing or resetting a password, deleting an account.
- **Tasks:**
  1. **Rules:** what a name and a password may look like, with their numbers, codes and page states, in the spec first. PostgreSQL cannot store the character NUL, so today a name with it gives 500 instead of a refusal (tried).
  2. **`POST /api/auth/register`:** creates the account of a passenger and signs in with it; refusals with a code (`ACCESS-5`).
  3. **Pages:** create an account, sign in with it; both reached from the start page.
  4. **README:** where the accounts are kept, how to delete them, and not to take a password that is used elsewhere.
- **Deliverables:** registration, sign-in form.
- **Tests:** server tests, component test of both forms, browser test 1 extended.
- **Accepted when:**
  - [ ] Browser test: a visitor creates an account, lands on `/book`, signs out and signs in again with the form.
  - [ ] Server test: a name that is taken, also in capitals, gives 409; a name or password against the rules gives 400 with the code of the spec. Nothing is stored in either case.
  - [ ] Server test: a request that also asks for the role of a driver creates a passenger, and the access test passes with the new row.
  - [ ] The database holds no password in readable form.
  - [ ] Component test: a refusal stands at its field, and what the visitor typed stays, except the password.
- **Done when:** nothing on top.
- **Risks:** People type their real name and a password they use elsewhere; the page asks them not to. On the internet anybody could create accounts without end, so M10a switches registration off. A cookie can outlive its account for up to a day; so far only `GET /api/auth/me` notices that, and before rides belong to accounts (M4a) every route has to.

### M4a Book a trike: one winner

P0 · L · needs M3b · **Not Started**

- **Objective:** A booking over HTTP finds the nearest suitable trike and never gives one driver or one passenger two rides, whatever happens at the same moment.
- **Scope:** In: ride, search, first offer, unique indexes, stored price. Server only. Not in: accepting and driving (M4b), battery (M6). No page calls it yet, so nothing half-finished is visible.
- **Tasks:**
  1. **Repeat three things on PostgreSQL first**, each in a small test: saving the same ride object again after a refused insert; holding a save with an interceptor; price parts in a JSON column. They worked in the audit with EF Core 10 on SQL Server.
  2. **Ride:** states, the one set of open states in Domain, table with copied stops, metres, price parts, deadline, step times, row version.
  3. **Two unique indexes** over the open states, for driver and passenger; the filter text comes from the set in Domain.
  4. **Search and booking:** `BOOK-1` to `BOOK-6`; `GET` for own and current ride; 404 for strangers. *(Cut here if one session is not enough.)*
  5. **Race tests:** the interceptor holds two saves and releases them in a chosen order; permanent counter-test without the driver index.
  6. **ADR 3:** the guard, in the owner's own words.
- **Deliverables:** booking API, race tests with counter-test, ADR 3.
- **Tests:** server tests on real PostgreSQL with their own small route file and drivers.
- **Accepted when:**
  - [ ] Two passengers, one free trike, both saves held: one ride Requested, one NoDriverAvailable. Without the driver index the same test finds two open rides for one driver.
  - [ ] Two passengers, two trikes, same nearest trike, both saves held: both rides are Requested with different drivers.
  - [ ] Double click with one free trike, both saves held: 201, then 409 `ride-already-open` with the first ride's id, and one row. The same with one free trike of each type, one "regular" and one "e-trike" request.
  - [ ] Search: trikes 100 m inside the radius are found and 100 m outside are not, to the north and to the east, and the SQL of the search contains `ST_DWithin`; offline, busy, wrong type and too few seats are never asked; the shortest approach comes first.
  - [ ] Nobody suitable: the ride is stored as NoDriverAvailable, without an error.
  - [ ] A ride for two people at night stores the same price parts as the estimate of that moment. After a change of the tariff they are unchanged and a new estimate differs.
  - [ ] From here on the access test also calls every route with `{id}` on a real ride of two other people, as a second passenger and a second driver: 403 for the wrong role, otherwise 404, and the ride is unchanged.
  - [ ] A price, passenger or state in the request body is ignored; the refusals of M3b and an unknown type give 400 here too.
  - [ ] The owner explains the race without notes. ADR 3 names the rejected option and the test that proves the choice.
- **Done when:** nothing on top.
- **Risks:** Highest technical risk of the plan. If saving the same object again fails on PostgreSQL, use a new scope for every candidate.

### M4b The ride runs

P0 · L · needs M4a, Q9 · **Not Started**

- **Objective:** A booked ride runs to its end with a simulated driver, and a plain page shows it.
- **Scope:** In: ride steps, simulated drivers, approach and trip, full ride response, "Book" button. Not in: the ride on the map (M4c), people as drivers (M7a).
- **Tasks:**
  1. **Ride steps:** the table of spec section 4 with all commands, also those whose routes come later (cancel, decline, close).
  2. **Loop:** after moving the trikes, simulated drivers accept, arrive, start and complete; each ride in its own scope with its own error handling.
  3. **Legs for rides:** finish the leg, approach, trip, home for stationed trikes; seconds to arrival (`MOVE-5`, `MOVE-6`). *(Cut here if one session is not enough.)*
  4. **Ride response:** all fields of spec section 5 marked M4b.
  5. **Page:** "Book" in the form; `/ride/{id}` shows state and times as text, read every 3 seconds.
- **Deliverables:** complete simulated ride, plain ride page.
- **Tests:** table test in Domain, server tests with a fake clock, one test with the real timer.
- **Accepted when:**
  - [ ] On a fake clock the loop steps alone bring a ride booked over HTTP to Completed and a stationed trike back to its stop. One more test lets the real timer run until the ride is Matched.
  - [ ] Table test: seven states, all commands, and passenger, driver and stranger give exactly the results of spec section 4; every refusal changes nothing.
  - [ ] A trike chosen in the middle of a leg finishes it and reaches the pickup without a jump (same limit as in M2b), within 3 seconds of the time that the first "seconds to arrival" gave.
  - [ ] The ride response has exactly the fields of the spec, also after the ride has ended; a ride that was never matched contains no name, body number or position of a driver (`ACCESS-3`).
  - [ ] A second server on the same database, started in each of the four open states and once after more than 20 seconds, brings the ride to Completed.
  - [ ] The owner books in the running stack and sees the text reach "Completed".
- **Done when:** nothing on top.
- **Risks:** Loop and booking change the same ride. The row version decides; the loop skips the ride until the next second.

### M4c Passenger ride page

P0 · M · needs M4b · **Not Started**

- **Objective:** The first complete ride in the browser.
- **Scope:** In: a page for each state, own trike on the map, driver card, times, receipt, shared error states. Not in: finished look and recordings (M4d), live connection (M5), cancel and reasons (M6).
- **Tasks:**
  1. **Pages** for the seven states as in spec section 6.
  2. **Map:** pickup, drop-off, own trike with its line, time to arrival; from Matched until the ride ends no other trike (`LOOK-5`), or the own one would be drawn twice.
  3. **Receipt** with the stored price parts and "pay cash to the driver".
  4. **Shared states:** loading, error with "try again", expired session, ride not found; an open ride is found again after a reload and from `/book`.
  5. **Browser test 2** (passenger ride), and one typed file of **example answers** for the component test, which M4d uses again.
- **Deliverables:** passenger side for the normal ride, browser test 2, example answers.
- **Tests:** component test over all states, browser test 2.
- **Accepted when:**
  - [ ] Browser test at the phone size of `LOOK-1`: books the short pair with the keyboard only, finds the steps Matched, DriverArrived and InProgress with their times, reloads in mid-ride and reaches the receipt. Its amount equals the one shown right after booking.
  - [ ] In the same test, during the trip, the own trike moves more than 10 m on the map between two readings, and no other trike is on the map.
  - [ ] In the same test the ride page still has the map of the booking page, not a new one (`LOOK-1`).
  - [ ] Component test: each of the seven states shows its page, and the three final states show "Book again".
  - [ ] An answer 401 during a ride leads to the sign-in button and, after signing in, back to the same ride.
- **Done when:** nothing on top.
- **Risks:** A ride lasts up to about three and a half minutes, so the browser test needs its own time limit.

### M4d Page design

P1 · L · needs M4c; second half: Q14 · **Not Started**

- **Objective:** Every page a passenger can reach looks like one finished product on phone and computer, and a test notices when it no longer does.
- **Scope:** In: look test, shared parts, every state in both layouts, the look the owner picks, view of the map, movement, first recordings. Not in: new functions, routes or fields; the driver's pages (M7a and M7b use the same parts).
- **Tasks:**
  1. **Look test** (browser test 5) with its counter-test, first red on the pages of M4c. So far it was tried only on plain HTML, so begin with one page state. One new package, only for tests: `@axe-core/playwright`, the accessibility scan. It finds, for example, pale text and buttons without a name.
  2. **Shared parts:** button, field and choice row, notice with one button, list of steps, price parts.
  3. **Pages:** start page, the pages of M3c, booking and ride page in all states, and the shared states, built from these parts (`LOOK-1` to `LOOK-4`). Names of stops already appear only where there is room (`LOOK-7`, built in M2a), because the scan cannot judge names that overlap.
  4. **Three drafts** of the look, each only another `theme.css` (the two not in use stay outside `client/src`), shown to the owner on the real pages with the real map at both sizes; the device view of the browser (F12) shows the phone size. *(Cut here if one session is not enough. The first draft stays in use until the owner has picked one.)*
  5. **The picked look** (Q14) and one list of at most ten corrections by the owner; the other drafts are deleted.
  6. **Map:** views as in `LOOK-5`; own trike larger and with a ring; light edge around lines and markers; paler tiles.
  7. **Movement** as in `LOOK-6`.
  8. **README:** one picture with both sizes and a GIF of a complete ride; title and icon of the browser tab.
- **Deliverables:** shared parts, theme file, look test, picture and GIF.
- **Tests:** look test; browser tests 1 and 2 stay as they are.
- **Accepted when** (points 1 to 6 belong to the first half):
  - [ ] Look test: every row of spec section 6 that needs a case by now has one, and so have the shared states; each is opened at both sizes.
  - [ ] In every case, with the longest stop names and a night price, panel and map stand as `LOOK-1` says. Heading and large figure are the ones of the spec and the largest texts in the panel; the main button is the one of the spec, and no other button has its colour. All three lie completely inside the window, and nothing covers them, the OpenStreetMap credit or "invented data" (`LOOK-2`).
  - [ ] In every case the accessibility scan finds nothing and leaves no contrast undecided, and every button and field is at least 44 x 44 px and shows its ring when reached with Tab (`LOOK-4`).
  - [ ] No file under `client/src` except `theme.css` holds a colour value, and the pages load nothing from another server than the app and the tile server (`LOOK-3`).
  - [ ] While a price is loading, "Book" already stands where it stands afterwards. When an answer fails, the error with "try again" stands in the panel, and the map is still there.
  - [ ] Permanent counter-test: with all style sheets switched off, heading and button are still found, but the same checks report the missing layout and the small buttons.
  - [ ] In a fixed example the trike stands at the start of its leg, 1.4 km west and 0.7 km north of the pickup. A page that comes to Matched then shows trike and pickup uncovered, at least 24 px from the map's edge and at least a third of the map's shorter side apart, at both sizes; the same for InProgress and the drop-off. After "Book again" all twelve stops are in view (`LOOK-5`).
  - [ ] Between two points a trike is seen at five or more places, and no other animation is set to more than 300 ms. A new view of the map stands still within half a second, measured by the place of a stop, because the browser does not list what Leaflet moves by script. With less motion switched on, trike and stop are seen only at their old and new place, and no animation runs (`LOOK-6`).
  - [ ] The owner has seen start, booking and ride page with the real map at both sizes and picked the look (Q14). Each correction is done or on the list after v1.0. The README shows the picture and the GIF, both with a readable OpenStreetMap credit.
- **Done when:** browser tests 1 and 2 pass unchanged.
- **Risks:** Design has no natural end: one choice, one list of corrections, and the two sessions the owner has chosen; a third needs a new yes. If the first half needs more than one session, or Q14 is still open, M5 and M6 come right after the first half, and the second half before the tag `v0.5`. The tests see a blank map, so only the owner notices markers or names that drown in the real one. The tests prove that everything is reachable, readable and uniform, not that it is beautiful, and the README claims no more.

### M5 Live push

P1 · M · needs M4d (first half) · **Not Started**

- **Objective:** Every step of a ride appears at once, and the app still works when the live connection fails.
- **Scope:** In: hub, two messages, one client service, fallback. Not in: commands over the hub.
- **Tasks:**
  1. **Hub** `/hubs/rides`: signed in only, nothing a client can call, sends with `Clients.User` (`LIVE-1`).
  2. **Sending** after each saved change and when a leg starts or ends; `trikeMoved` from the loop, only while the ride is open.
  3. **Client service:** one owner of the connection, state as a signal ("live" or "polling"), reconnects without end, reads at once on connecting and when the tab becomes visible (`LIVE-3`).
  4. **Signing out**, or a change of person from another tab: the page closes the connection, because the server keeps it open for the first person (T15). The next person gets a new one.
- **Deliverables:** live ride page, browser test 2 in two versions.
- **Tests:** server tests with a .NET SignalR client and the cookie, component test of the service, browser test 2 twice.
- **Accepted when:**
  - [ ] Browser test: the page says "live" and once during the trip lets 6 seconds pass without reading the ride; still each step shows at most 3 seconds after its stored time, and during the trip the own trike moves at least every 3 seconds.
  - [ ] The test of M4c with every request to `/hubs` refused: the page says "polling", and the ride completes.
  - [ ] Server test: a connected outsider receives nothing about a stranger's ride; the first message they get is about their own, later ride.
  - [ ] Server test: the passenger gets `rideChanged` when the trike turns from its earlier leg to the pickup. After the ride has ended no `trikeMoved` arrives.
  - [ ] Component test: after a lost connection the service says "polling" and returns to "live" without a reload; signing out and a change of person close the connection.
- **Done when:** nothing on top.
- **Risks:** With a fallback of 3 seconds the time limit alone would pass without push. Therefore the test also reads "live" and looks for the pause.

### M6 Battery, vehicle choice, cancel

P1 · L · needs M5 · **Not Started**

- **Objective:** A passenger can ask for an e-trike, sees why one cannot come, and can cancel at a known price. All five showpieces are visible.
- **Scope:** In: battery rule, list of skipped drivers, vehicle choice, "why this driver", cancel, release v0.5. Not in: declined offers (M7a).
- **Tasks:**
  1. **Battery check** after the search; skipped drivers stored with the ride in the same save (`BATTERY-1`, `OFFER-6`).
  2. **Charge** lowered on completion, battery swap, same save (`BATTERY-2`, `BATTERY-3`).
  3. **Form and page** from the parts of M4d: any, regular or e-trike; "why this driver"; no-driver page with reason and "book any trike instead". *(Cut here if one session is not enough.)*
  4. **Cancel:** route with the fee the page showed, table of fees, pages (`CANCEL-1`, `CANCEL-2`).
  5. **v0.5:** README with the table of the five showpieces (links to code and test), the trip that shows the battery refusal, a short section on how the coding agent is used (Q11), and the note that all drivers are simulated so far; tag; ask an outsider for M9 and let them try.
- **Deliverables:** v0.5, browser test 3.
- **Tests:** unit tests from the battery examples, server tests, browser test 3 (battery and cancel).
- **Accepted when:**
  - [ ] All four battery cases of spec section 7 pass, and the ride response names approach, charge left and charge needed.
  - [ ] Twenty ordinary e-trike rides in a chain (each booked at once where the last one ended, `BATTERY-3`), from fixed start positions, all find a trike. The first has an approach and ends without a swap: the stored charge has fallen by exactly approach + trip. A later one ends with a swap: the stored charge is back at its seeded value.
  - [ ] Browser test: "e-trike" from the battery stop to the other end shows charge left and charge needed; one tap books any trike; cancelling after the arrival shows PHP 20 first and records it.
  - [ ] Server test for every state: the ride response names the fee of the spec, and cancelling records it. If the fee has risen since the page was read, the answer is 409 `fee-changed` and nothing is cancelled.
  - [ ] The list of skipped drivers in the response contains no name, body number or id.
  - [ ] The owner has shown three people who do not know the project a picture of the page in Matched, at computer size, for five seconds. At least two could then say what is happening and when the trike comes. If fewer than three could be asked, the note in the pull request says how many.
- **Done when:** M4d is complete, and the tag `v0.5` is on `main`.
- **Risks:** Full entry, therefore the cut after task 3. With the numbers of M2a every e-trike ride ends with a swap: a charge can lie at most 640 m above the swap level, and the shortest route has 677 m. So no ride can end without a swap, as the second point above asks, and in M7b no driver would see the charge fall. The owner decides about `BATTERY-3` before the tests are written.

### M7a A person is asked

P1 · L · needs M6 · **Not Started**

- **Objective:** A visitor signs in as driver, goes online at a stop, and accepts or declines an offer in time.
- **Scope:** In: driver page up to the accepted offer, online and offline, next driver after a decline or silence. Until M7b the loop drives an accepted ride to its end, as it does for simulated drivers, so nothing hangs in between. Not in: the driver's own steps (M7b).
- **Tasks:**
  1. **Routes:** current, online, offline, accept, decline (spec section 5).
  2. **Next driver** after a decline or silence, nobody twice, end as NoDriverAvailable; silence sets a person offline (`OFFER-1` to `OFFER-6`).
  3. **People first** as a setting, on in the compose file, off in the search test; the passenger's page says so. *(Cut here if one session is not enough.)*
  4. **Driver page** from the parts of M4d: offline with reason, waiting with map and charge, offer dialog with countdown.
  5. **Sign-in buttons** for a regular trike and an e-trike; `/driver` and `/book` send the wrong role to its own page; signing out sets the driver offline.
- **Deliverables:** driver page up to "accepted".
- **Tests:** server tests on a fake clock, component tests of dialog and redirects.
- **Accepted when:**
  - [ ] Server test: A is silent for 20 seconds, B is asked, A is offline and not asked again. A decline also leads to B, and A stays online. With nobody left the ride ends as NoDriverAvailable. If a booking takes B at the same moment, the one after is asked. The list shows each reason.
  - [ ] With "people first" on, a person farther away is asked before a nearer simulated trike; with it off, the nearer one is asked.
  - [ ] Accepting works at 19 seconds and gives 409 `offer-closed` at 20. A driver whose offer has moved on gets 404. The page says "This offer is no longer open" in both cases.
  - [ ] After a server stop longer than 20 seconds during an offer, a simulated driver is still online and the ride goes on.
  - [ ] Going online puts the trike at the chosen stop. Going online or offline during an offer or a ride gives 409; signing out, also by signing in as somebody else, works and sets the driver offline at once, and the offer runs out.
  - [ ] On every driver route a passenger gets 403. A passenger who opens `/driver` lands on `/book`, a driver who opens `/book` lands on `/driver`.
  - [ ] Component test of the dialog: counts down to the server's deadline, button dead at zero, a double tap sends one request.
  - [ ] A ride accepted by a person reaches Completed.
- **Done when:** nothing on top.
- **Risks:** Riskiest entry of the driver side. If it fails, v0.5 remains.

### M7b A person drives

P1 · M · needs M7a · **Not Started**

- **Objective:** One person alone, or two people in two browsers, complete a ride with a person as driver.
- **Scope:** In: arrive, start, complete, driver's ride page, test request, two-browser test. Not in: forced collisions and absent drivers (M8).
- **Tasks:**
  1. **Routes** arrive, start, complete with "not there yet"; the loop stops acting for people (`STEP-1`), so the last test of M7a is deleted; browser test 4 takes its place.
  2. **Page `/driver/ride/{id}`:** map with own trike and line, next step with "in 25 s" until it is possible, charge, "cash to collect" at the end. The button of each step stands in the same place, so a double tap must not take two steps.
  3. **Test request** with one invented passenger per driver account (`OFFER-7`).
  4. **Browser test 4:** two signed-in browsers.
- **Deliverables:** both roles playable, browser test 4.
- **Tests:** server tests, component test of the step button, browser test 4.
- **Accepted when:**
  - [ ] Browser test with two browsers: online at a stop farther from the pickup than a stationed trike, book, accept, arrive, start, complete. The offer's heading has the focus, and two presses of Esc leave it open. Each step shows in the other browser at most 3 seconds after its stored time, both show the same amount, and the driver goes offline at the end.
  - [ ] Arrive or complete before the trike is there gives 409 `not-there-yet` and changes nothing; when it gets there, both people get `rideChanged`. With an e-trike, completing lowers the charge (`BATTERY-2`).
  - [ ] After a reload the driver's page shows the same step; at the end it still shows "cash to collect", and in the browser test a new offer opens over it within 3 seconds.
  - [ ] A test request fits the trike's charge and reaches only the driver who asked, although another driver waits at the same stop. After a decline the next test request works at once. Offline or busy it gives 409.
  - [ ] Component test: two taps on the step button within half a second take one step, also when the answer to the first arrives between them.
  - [ ] The owner completes one ride alone as driver.
- **Done when:** nothing on top.
- **Risks:** The person can miss the offer while testing by hand; the test request can be repeated at once.

### M8 Collisions, restarts, absent people

P1 · M · needs M7b · **Not Started**

- **Objective:** A ride never hangs and never ends in a mixed state when two things happen at once, the server stops or somebody leaves.
- **Scope:** In: forced collisions, closing abandoned rides, messages for bad endings, ADR 4. Not in: new features.
- **Tasks:**
  1. **Forced collisions** with the interceptor from M4a: cancel and accept, accept and expiry, cancel and arrive.
  2. **Closing** as the first part of the loop step; closing time in the ride response and on both pages (`CLOSE-1`).
  3. **Messages** for the driver: missed, too late, cancelled by the passenger, closed by the timer.
  4. **ADR 4:** stored offers and exactly one running app.
- **Deliverables:** collision tests, closing rule, ADR 4.
- **Tests:** server tests with a fake clock and forced order, component test of the messages.
- **Accepted when:**
  - [ ] Each of the three pairs in both orders: the first change wins, the second changes no column and gets 409 if it was a request.
  - [ ] With a person asked, a second server on the same database and a clock past the deadline asks the next driver.
  - [ ] For each of the three steps, and for a trike that already stood at the pickup ten minutes before the offer: undone for 4:59 minutes the ride is open, at 5:00, also if the server was down in between or the driver signed out right after the previous step, it is Cancelled without a fee and the driver is offline. The passenger can book and the driver can go online again at once.
  - [ ] A ride with a simulated driver survives a server stop of one hour and completes.
  - [ ] Component test: each of the four messages appears with one button.
  - [ ] ADR 4 says that exactly one app may run, names the rejected option and the test that proves the choice.
- **Done when:** nothing on top.
- **Risks:** The closing rule must count from the moment a step became possible, or it cuts long drives.

### M9 Release 1.0

P1 · M · needs M8 and an outsider with Docker · **Not Started**

- **Objective:** Somebody who does not know the project understands it, starts it and plays both roles without help.
- **Scope:** In: README, recordings, diagram, ADR 5, outsider's test. "My rides" only if there is room. Not in: hosting.
- **Tasks:**
  1. **README:** what it is, start command, five-minute guide for both roles, diagram, the table of the five showpieces brought up to date, what is invented or sped up, that the stored routes are car routes, and what is not covered, how the coding agent was used, and the technology by name: ASP.NET Core MVC controllers, EF Core, PostGIS, SignalR, Angular.
  2. **Recordings:** GIF with two windows, video of two minutes, both with the OpenStreetMap credit; the video also names openstreetmap.org/copyright at its end or in its description.
  3. **ADR 5:** what was left out and why.
  4. **Outsider's test**, then repair what stopped them.
  5. **Optional:** `GET /api/rides` and the page "my rides".
- **Deliverables:** release v1.0.
- **Tests:** all suites on the tagged commit; if task 5 is built, one server test.
- **Accepted when:**
  - [ ] A person who does not know the project completes one ride as passenger and one as driver on their own computer, with the README alone (fallback: see Risks). Result, duration and questions are written down without their name.
  - [ ] The CI run of the pull request contains server tests, client tests, production build, the README's command and five browser tests.
  - [ ] The README has every part of task 1, shows the GIF and links the video. Each showpiece links to code and test.
  - [ ] Five decision records exist. 1 to 4 name the rejected option and the test that proves the choice, 5 gives the reasons.
  - [ ] The owner explains each showpiece without notes.
  - [ ] If "my rides" is built: list and receipt show the same total, and another passenger's rides never appear.
- **Done when:** the tag `v1.0` is on `main`.
- **Risks:** Nobody is available with Docker: ask at v0.5, if possible somebody with an ARM computer, because it emulates the database and nobody has tried that; the README says so. If nobody is found, the owner follows the README on a computer or virtual machine that has never seen the project, and the release notes say so.

### M10a Private trial on the internet

P2, optional · M · needs M9, Q13, a hosting account with a payment card · **Not Started**

- **Objective:** The same app runs safely on the internet, for a few invited people.
- **Scope:** In: hosting, HTTPS, secrets, stored cookie keys, limits on cost. Not in: strangers, a published link.
- **Tasks:**
  1. **Host** chosen by the owner; one small server or service, one app instance.
  2. **Production settings** from [spec section 9](spec.md#9-only-for-a-public-site-m10a-and-m10b): secrets at the host, refusal of the repository's passwords, forwarded headers, "people first" off, the check from outside, a restart after a crash, a size limit for logs. Look for a newer database image, because no alert covers it.
  3. **Cookie keys** in the database. That a sign-in ends after one day, also with steady use, is in place since M3a (`ACCESS-6`).
  4. **Accounts:** `Demo__SeedAccounts` stays off. Each start creates the missing accounts of the invited people, drivers with a trike, with passwords from the host's secrets, and the form of M3c replaces the sign-in buttons. Registration is switched off. No password is in the client files.
- **Deliverables:** private address, short operating note (deploy, roll back, reset, sign everybody out, monthly rebuild with patched images and libraries). The names of the invited people never go into the public repository, the address not before M10b.
- **Tests:** a small check script against the live address; a server test with the fake clock for the end of a sign-in.
- **Accepted when:**
  - [ ] HTTP leads to HTTPS; the cookie is Secure, HttpOnly and Strict; the database port does not answer from outside; an error shows no stack trace.
  - [ ] With `Demo__SeedAccounts` off, the app refuses to start with the database password from the repository.
  - [ ] Every login published in the README gives 401, and nobody can create an account; an invited person signs in with the form and completes a ride.
  - [ ] After a redeploy a signed-in browser is still signed in; after the step "sign everybody out" it is not. With the fake clock and one request an hour, the answer after one day is 401. The host shows exactly one instance.
  - [ ] The owner has set a hard spending limit, or the server has a fixed monthly price.
- **Done when:** the operating note was used once for a redeploy and a rollback, stopping the app on purpose brought the owner a mail within 15 minutes, and after one night without anybody touching it the app has not restarted, trikes still move and no ride is open.
- **Risks:** Costs of about 5 to 12 US dollars a month (S9 to S15). Some hosts start two instances by default (S10).

### M10b Open to visitors

P2, optional · L · needs M10a and the test request of M7b · **Not Started**

- **Objective:** Strangers can try both roles without seeing or blocking each other.
- **Scope:** In: throwaway accounts, limits, nightly deletion, content security policy, public link. Not in: registration with e-mail, real data. The owner first says whether visitors may also create lasting accounts here (`ACCESS-5`).
- **Tasks:**
  1. **Throwaway accounts** for either role, with their own trike for drivers; the normal search leaves signed-in drivers out. *(Cut here if one session is not enough.)*
  2. **Limits** per real client address and in total; nightly deletion.
  3. **Content security policy** for the app and the map tiles.
  4. **Notice** on the start page: invented data, what is stored, when it is deleted. Link in the README.
- **Deliverables:** public demo.
- **Tests:** server tests for limits and deletion, check script against the live address.
- **Accepted when:**
  - [ ] A visitor's booking is never offered to another visitor. Two strangers use the driver page at the same time and never see each other's offers; one gets 404 on the other's ride.
  - [ ] The limit stops one address without stopping another, also when it sends a made-up `X-Forwarded-For` header; at the total cap no further account is created.
  - [ ] After the nightly job the throwaway accounts older than one day are gone, and those of the invited people are still there.
  - [ ] The policy allows only the app and the tile server, and tiles still load.
  - [ ] A visitor without an account completes a ride over HTTPS.
- **Done when:** the link is in the README.
- **Risks:** Abuse and cost; the total cap and the spending limit (or fixed price) bound both.

## After v1.0

Nothing here is prepared in advance. Each item starts with a decision of the owner and new rules in the spec.

| Item | Priority | Category | Why not now |
|---|---|---|---|
| Read-only operations page with an admin role | P3 | Recommended after MVP | No ride needs it; first on the original cut list (PLAN 209) |
| Cancelling by the driver, for example if the passenger does not come | P3 | Recommended after MVP | In no original document; a ride that the driver does not continue closes by itself after 5 minutes (`CLOSE-1`) |
| Zones of driver associations | P3 | Future enhancement | Real franchises cover zones (D10); needs local data |
| Legal discounts of 20%, extra charge for heavy luggage | P3 | Future enhancement | Needs a look at ID or luggage in person (D08, Dx6) |
| Price confirmed again at boarding | P3 | Future enhancement | Real fares are settled there (Dx1) |
| Battery in five steps with a charging state | P3 | Future enhancement | How drivers read it in reality (Dx4) |
| Free pins with a routing server of its own | P3 | Future enhancement | Public servers may not be used like that (S1, S16) |
| Real positions from phones | P3 | Future enhancement | Needs consent, HTTPS and a protected map; does not work with a locked phone (C01, C11) |
| Driver papers with approval, reasons for declining, queue at a terminal | P3 | Future enhancement | Real drivers need papers (Dx3), but no ride in this demo needs any of the three |
| Notifications, offline use | P3 | Future enhancement | Needs an installed app (C02) |
| Dark look, logo, own map style, a second round of design for the driver's pages | P3 | Future enhancement | No showpiece needs them, and a dark look doubles every case of the look test |
| Ratings, wallet, card payment | P3 | Not recommended | No user needs them here; Stripe does not serve the Philippines (Sx5) |
| Message broker, Redis, mediator, event sourcing, microservices, NgRx, generic repository | - | Not recommended | One process and one database do the job |
| Coverage targets, load tests, more browsers | - | Not recommended | They cost upkeep and prove none of the five showpieces |
| Comparison of screenshots by machine | - | Not recommended | It shows that something has changed, not that it is worse, and pictures differ between Windows and the Linux machines of CI |
