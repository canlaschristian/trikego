# TrikeGo implementation plan

How far the work is stands in the [milestones](milestones.md). This plan replaces the original implementation plan, which is kept in [archive](archive/).

## 1. Where things are written

| File | Holds | Changes when |
|---|---|---|
| [spec.md](spec.md) | Every rule, number, state, route and page; the owner's answers | behaviour changes, before tests and code |
| this file | How the system is built and tested | the design changes |
| [milestones.md](milestones.md) | Order, tasks, acceptance points, status | an entry starts or ends |
| [getting-started.md](getting-started.md) | Set-up of machine, repository and coding agent; the session loop | tools change |
| `adr/` (from M2b) | Five short decision records in the owner's own words | once each |
| [audit/](audit/2026-12-27-plan-audit.md) with the later [note on page design](audit/2026-12-28-page-design.md), [archive/](archive/) | Why the plan looks like this; the original documents. Not in the public repository (Q11), so links to them work only on the owner's computer | never |

A fact stands in one file only. If two files disagree, the spec wins.

## 2. Goal and scope

TrikeGo is a portfolio project: a ride-hailing app for tricycles, regular and electric, in one real city with invented people.

- **MVP = v1.0:** a stranger clones the repository, runs one command and completes a ride as passenger and as driver, with invented data on their own computer.
- **Production = a public site**, optional after v1.0, still with invented data only.
- Real passengers, drivers, positions and money are not planned.

**Five things are built to be shown.** Everything else may be simple. Each has a test that fails when the feature is removed.

| Showpiece | Proof | Entry |
|---|---|---|
| No driver and no passenger ever gets two rides | Forced race, and a permanent counter-test without the guard that finds two rides | M4a |
| Search in the database with PostGIS | Trikes 100 m inside and outside the radius, in two directions; the SQL contains `ST_DWithin` | M4a |
| Live push | Every step within 3 seconds while the page asks only every 15 | M5 |
| Battery rule of the e-trike | 7.8 km accepted, 7.7 km refused, with the reason on the page | M6 |
| Page design: every page state in one look, on phone and computer, the next step always in view | The look test opens every page state with an example answer and measures it at two sizes. Permanent counter-test: with the styles switched off, the same checks report faults | M4d |

**In v1.0:** moving map without sign-in, one-click sign-in for two roles, accounts that passengers create themselves, price before booking, booking, simulated and human drivers, offers with a countdown, live ride page, cancel with fee, receipt, "why this driver", test request, one look for phone and computer.
**Not in v1.0:** admin page, free pins, GPS, ratings, wallet, promo, peak price, dark look, public hosting. The complete list with reasons is in [milestones](milestones.md#after-v10) and in the [review of the original plan](audit/2026-12-27-original-plan-review.md#4-every-other-original-requirement).

## 3. Technology

Versions are pinned in the repository. Newer versions are no reason to change; a reported security hole is.

| Part | Choice | Why |
|---|---|---|
| Server | .NET 10 (LTS), ASP.NET Core MVC controllers | .NET 8 has had no support since November 2026 |
| Data | PostgreSQL 17 with PostGIS (`postgis/postgis:17-3.7`), EF Core, Npgsql and NetTopologySuite 10.0.x | Radius search and unique indexes belong in the database |
| Accounts | ASP.NET Core Identity with a cookie (Q6) | One address, no tokens in the browser |
| Live | SignalR, only from server to browser | Commands stay testable as plain HTTP |
| Client | Angular 22 with its router, signals, Tailwind with one theme file, Leaflet 1.9.4, OpenStreetMap tiles | Live, stateful pages; no NgRx at this size; a few shared parts instead of a component library |
| Tests | xUnit, Testcontainers, a fake clock, Angular's test runner, Playwright with the accessibility scan `@axe-core/playwright` | One owner for each kind of check |
| Start | Docker Compose: `app` and `db` | One command |
| Tools | Node 26, `dotnet-ef` as local tool, GitHub Actions | |

Use the default Ubuntu-based .NET image: Alpine and chiseled images have no time zone data, and the night rate needs it.

## 4. Structure

```
browser --HTTP, /hubs--> app (one process: API, client files, hub, background loop) --> db (PostGIS)
```

| Project | Holds | May reference |
|---|---|---|
| `src/TrikeGo.Domain` | Ride states, price, position on a route, battery rule. Pure functions and small classes | nothing, not a single package |
| `src/TrikeGo.Application` | Use cases, search, the classes behind the tables, `IAppDbContext`, `IRideNotifier` | Domain, EF Core and NetTopologySuite, no database provider |
| `src/TrikeGo.Infrastructure` | DbContext, migrations, seed, Identity | Application, Npgsql |
| `src/TrikeGo.Api` | Thin controllers, hub and notifier, background loop, start-up | all |
| `client` | Angular app: the frame with the one map, pages, shared parts, `theme.css`, one typed file of example answers for the tests | |
| `data` | Tariff, stops, routes and the fleet (type, seats, start stop, stationed or roaming, charge), with source and licence notice; the script that fetches the routes, run by hand only | |
| `tests/TrikeGo.Domain.Tests`, `tests/TrikeGo.Integration.Tests`, `tests/stack`, `tests/e2e` | see section 8 | |

An interface exists only where something is really swapped or a reference would point the wrong way.

**Tables**

| Table | Main columns |
|---|---|
| `accounts` | sign-in name, scrambled password, display name, role. Identity brings along `account_claims`, `account_logins` and `account_tokens`; they stay empty |
| `drivers` | account (empty for simulated ones), name, body number, simulated, home stop (only stationed ones), waiting time between legs, online, reason for being offline |
| `vehicles` | driver, type, seats, charge, seeded charge |
| `trike_positions` | driver, fixed random map id, leg (from, to, start time), leg count, point as `geography(point, 4326)` |
| `rides` | state, passenger, driver, both stops (id, name, coordinates), metres, people, wished type, price parts (JSON), offer deadline, approach metres, one time per step, fee, who ended it, row version (`xmin`) |
| `ride_skipped_drivers` | ride, driver, reason, approach metres, charge left, charge needed |

Stops, routes and tariff are read from files at start. X is longitude, Y is latitude.

## 5. Booking, step by step

1. Check the request (`BOOK-1`), look up the route, calculate the price parts.
2. One query: online, no open ride, right type, enough seats, point within the radius (`ST_DWithin` in metres).
3. In memory: approach for each candidate, order (`BOOK-4`), battery check from the first on until one passes, and on from there whenever a next candidate is needed.
4. Save the ride with that candidate and the deadline.
5. The save is refused (`DbException.SqlState` 23505): look for the passenger's open ride. Found: answer 409 with it. Not found: put the next candidate into the same ride object and save again.
6. Nobody left: look for the passenger's open ride once more, then store NoDriverAvailable.

After a decline or silence steps 2 to 4 run again for the same ride. There a save refused by an index always means that the driver has just been taken, so the next candidate is tried at once.

**Why this is safe.** The ride row holds the driver from the first question to the end. Two unique indexes over the open states, one for the driver and one for the passenger, make a second open ride impossible, whoever writes it. The row version on the ride decides between cancel, accept, expiry and arrival: the later save fails, the ride is read again in a new scope, and the answer is 409. Neither `drivers` nor `trike_positions` needs a row version. The filter of both indexes is built from the one set of open states in Domain, and CI fails if a migration is missing.

**What was tried.** Steps 4 to 6, both race orders, the counter-test, the double click, the JSON price parts and the migration check ran in a throwaway program with EF Core 10.0.16 on SQL Server. PostgreSQL was not available, so M4a repeats them there first.

## 6. The background loop

One service, one step a second, in this order: (1) close abandoned rides, (2) move all trikes, (3) let simulated drivers act, (4) handle expired offers.

- The step is one method that receives the time. The timer calls it in the app, tests call it directly.
- Each ride has its own scope and its own error handling. A lost row version means: skip this ride until the next second. Each trike is moved by one statement of its own, so an error concerns only this one. An uncaught error would stop the whole app.
- Only the loop writes legs and points, except that going online sets the stop. Requests write rides.
- Everything it needs is stored (deadline, leg start), so a restart loses nothing.
- **Exactly one app may run**, also during development. With two, live messages reach only the browsers of the app that saved the step.
- Migration and seed run before the loop and the web server start.

## 7. Rules that are easy to break

- Time comes only from `TimeProvider` and goes into queries as a parameter. `DateTime.UtcNow` inside a query becomes the database's clock.
- The price parts class has settable (`init`) properties, not a positional record, or EF Core cannot read it back.
- `AppDbContext` names all columns in one loop, `body_number` instead of `BodyNumber`. Two things of rides must stay out of that loop (both tried). The row version: otherwise EF Core creates a real column that PostgreSQL never changes, and the guard of section 5 sees no conflict. The price parts in JSON: as an owned type they make EF Core throw an error, and as a complex type their column keeps its capital letter.
- The line of a stored route may name one point twice in a row; all eleven routes from PIMSAT University do. Whoever looks for a place between two points must not divide by a length of 0.
- Order at start-up: page files, then `UseRouting`, then sign-in, then access rules. `index.html` is a public fallback route; unknown `/api` paths, `/hubs` paths and missing files get their own public 404 routes. Tried: without the explicit `UseRouting` the fallback hides the scripts or sends visitors to a sign-in page that does not exist.
- The cookie handler redirects by default. .NET 10 answers controllers with 401 and 403 by itself, but still names a sign-in page in the answer, and where no route answers it redirects to that page, which does not exist (tried). So it is set to answer 401 and 403 and nothing else.
- Every refusal carries a `code`. A general one is set for each status in one place, and a controller that wants another one sets it afterwards: handing it to `Problem(...)` makes ASP.NET Core throw, because the key is there already (tried).
- The server keeps a live connection open for the person who opened it, also after signing out, and it accepts one from any other website that sends the cookie. Tried. So the page closes the connection on signing out and on a change of person, and the cookie stays `SameSite=Strict`.
- Never edit a migration that is on `main`. After a branch switch delete the database volume.
- Client: map, hub and timer callbacks write to signals. One component imports Leaflet. It stands in the frame of the app, outside the router outlet; pages only tell it what to show, through the service `MapView`. Own marker icons; a stop carries its name as a label, also where the map has no room to show it. Names on the map are text, never HTML. No page keeps its own copy of a ride. No price is calculated in the client.
- A `linkedSignal` works its value out again whenever its source is told of a change, also when the source has the same value as before; every answer of the server is a new object. So its source is a `computed` where only a real change counts (tried). It also remembers only values that somebody has read. The page that notices another person (`ACCESS-4`) must know who was there before, so an effect reads every answer, whatever the page shows (tried).
- When a button goes away while it has the focus, the next Tab can lead to the map and skip the new button, because Angular may put the new part in front of the old place (tried). So the frame gives the focus to the heading of the panel (`LOOK-4`). It checks this each time the page has been drawn, because a button may go away long after it was pressed.
- `httpResource`: `reload()` counts as loading, and after a failed read there is no value any more. A map that asks every three seconds must keep its last trikes itself. Otherwise "One moment" blinks, and one failed read empties the map.
- Trike markers are not keyboard stops. In the panel only the middle scrolls, and Tab reaches it. Heading and large figure stand in a fixed head, the main button in a fixed foot. Tried: otherwise longer content pushes the button out of view.
- The main button keeps its place from state to state. Tried: if the answer arrives between two quick taps, a double tap takes two steps, or books and cancels at once. So the buttons rest until half a second after the answer (`LOOK-2`), with `aria-disabled`, because Playwright waits for that before it clicks.
- Leaflet 1.9.4 writes the place of a marker as a transform on its outer element, and again at every zoom. So ring, size and effects belong on an inner element, and gliding is off while the map zooms or takes a new view, or all trikes drift over the map. For a glide the marker goes to its new point at once, its picture is set back by the same way, and a CSS transition lets this rest shrink to nothing. A trike whose place is unchanged must be left alone: an answer that comes a moment early otherwise stretches the end of its way over three more seconds (tried). Leaflet notices only changes of the window: call `invalidateSize` when the panel changes its size. As long as the map zooms, Leaflet ignores every other view, so a page that opens meanwhile gets the whole city only after `zoomend` (tried). Its credit has a slightly transparent background, which `LOOK-4` does not allow.
- The panel gets higher with the second stop, because the price parts need a place, and on a phone the map then gets lower. So the map can change between the two clicks of a double click. It knows one by the place on the screen, not by the stop that was hit. Tried: otherwise 4 of 11 double taps chose a wrong stop.
- Neither Leaflet 1.9.4 nor Angular's `animate.enter` looks at the visitor's wish for less motion. One CSS rule and Leaflet's own options switch it off (`LOOK-6`), with one exception: Leaflet slides the map to a new view by script, so that call itself needs `animate: false` (tried).
- With Tailwind's own colours switched off, a value in square brackets such as `bg-[#2563eb]` still works, so only a test can keep `LOOK-3`. Tailwind's classes lose against `leaflet.css` unless that file is loaded into Tailwind's layer `components` (tried).

## 8. Tests: who proves what

| What | Tool | Database | Clock |
|---|---|---|---|
| Prices, states, positions, battery, stops and routes file | xUnit in Domain.Tests | none | passed in |
| Routes, access, search, races, offers, loop, live messages | xUnit in Integration.Tests over HTTP | real PostGIS in a container | fake; timer off, tests call the loop step |
| Price panel, state to page, offer dialog, shared errors | Angular component tests | none | fake |
| Whole journeys | Four Playwright tests against the running stack | the stack's | real, simulator on |
| Look of every page state | One Playwright test with the pages of the running stack; it answers `/api` itself and refuses `/hubs` | none | times stand in the example answers |
| Start from a fresh checkout | `tests/stack/check.sh` in CI job `stack`, with the README's command | empty volume | real |

- **Forcing a race:** an EF Core save interceptor, only in the test project, holds the first two saves that contain an added or changed ride and releases them in a chosen order. If two saves are not held within 10 seconds, the test fails as "no race".
- **Restart:** a second server object on the same database, not a container restart.
- **Server tests** use a data folder of their own (round distances, empty fleet, the real tariff) and create their own drivers; only the seed test reads the real folder. No two test classes share a database.
- **Browser tests:** (1) start page with map and sign-in, then the price of a trip, (2) passenger ride, run with and without live connection, (3) battery and cancel, (4) two browsers, (5) look. One at a time, no retries, blank tiles, own time limit. Tests 1 to 4 run at the phone size of `LOOK-1`, test 1 also at the computer size; tests 2 to 4 have a passenger each, and none of the four expects a fixed fare. The OpenStreetMap tile rules forbid loading real tiles in such tests.
- **Fonts differ:** text is wider on GitHub than on Windows, so a sentence can take one line more there, and the map gets lower (tried). No browser test may rely on a height that depends on text. With Verdana the pages here come out as high as there.
- **Component tests with the map** fail on every logged error. What goes wrong while the map is drawn is only logged by Angular, and the test run hides the log of a green test (tried). One answer of the server can lead to the next question, so a test answers until the page is at rest. Otherwise it waits for ever (tried).
- **While a test holds the time of the page still,** the page draws nothing, and between two pages the panel is empty for a moment. So such a test looks at the page without waiting for an element (tried). Whoever clicks on the map after the panel has changed its height first waits until the map has come to rest, and whoever clicks in the panel waits until its buttons no longer rest. Otherwise Playwright repeats the click and scrolls the panel (tried).
- **Look test:** it measures and never compares pictures. "Not covered" is asked with `document.elementFromPoint`, because Playwright also calls a covered element visible. An open dialog answers for the whole page (tried), so there the test compares rectangles. Pictures and markers of the map let clicks through and never answer, so the test first gives everything `pointer-events: auto` (tried). A contrast that the scan cannot decide counts as a fault. It cannot judge a line that is cut off where the panel scrolls, so contrast is scanned in a window so high that nothing scrolls, and everything else at the two sizes. During a fade it misjudges colours, so the test runs with less motion switched on, except where it measures movement (both tried). For the counter-test the style sheets are switched off in the loaded page, not blocked, because Angular copies critical styles into the page. A picture of every case is kept with the CI run, for the owner to look at.
- Tests in the browser and in the client find things by role, label or text, never by class. Test names carry the rule number. There is no coverage target.

## 9. Deliberately left out

Generic repository, hand-made singletons, abstract factory, NgRx, one class per vehicle type or surcharge, chain of handlers, domain events, mediator, FluentValidation, Redis, message broker, a second service, nginx, CORS, token refresh, e-mail confirmation, password reset, second factor, external sign-in, freeze rules, component library, icon or animation package, Storybook, comparison of screenshots by machine. Each would add code without a job in v1.0. ADR 5 explains this in M9.

## 10. Decision records

| ADR | Decision | Written in |
|---|---|---|
| 1 | Stored routes, trikes moved by the server | M2b |
| 2 | Cookie or JWT | M3a |
| 3 | The guard against double booking | M4a |
| 4 | Stored offers and exactly one running app | M8 |
| 5 | What was left out and why | M9 |

Each is at most a page, written by the owner, and names the rejected option and the test that proves the choice (ADR 5: the reasons).
