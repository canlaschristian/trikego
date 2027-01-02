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
M3c Accounts for visitors
