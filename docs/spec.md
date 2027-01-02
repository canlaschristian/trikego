# TrikeGo specification

**Status: approved by the owner on 2026-12-28.** What is built so far stands in the [milestones](milestones.md#overview).

This file is the only place for rules. Tests carry the rule number in their name, for example `BATTERY-1`. Where no numbered rule covers an acceptance point, they carry the entry and the point instead, for example `M1-5`. A change in behaviour starts here, then in the tests, then in the code. Why the rules look like this: [decisions](audit/2026-12-27-decisions.md), for page design the [note of 2026-12-28](audit/2026-12-28-page-design.md). The folder `audit/` is not in the public repository (Q11), so links to it work only on the owner's computer.

## 1. Questions only the owner can answer

The rest of this file uses the owner's answer where there is one, otherwise the default. An empty last column means "not confirmed", also after this file is approved: the answer is still due with the entry named under "Needed for", and "default" is a valid answer. Reasons, alternatives and their cost are in [section 9 of the audit report](audit/2026-12-27-plan-audit.md#9-unresolved-decisions); for Q14, the second half of Q1 and the fifth showpiece (Q10) in the [note on page design](audit/2026-12-28-page-design.md).

| Q | Question | Default used here | Needed for | Owner's answer |
|---|---|---|---|---|
| Q1 | What is the project for, and what should it show most? | Portfolio project that shows server and pages alike. Invented people, invented money | M0 | Default, chosen on 2026-12-28 |
| Q2 | Which city and tariff? | Dagupan, Ordinance 2355-2025, special hire | M2a | Default, chosen on 2026-12-29 |
| Q3 | How is the extra kilometre charged? | PHP 10 per completed kilometre and ride, not per person | M3b | Default, chosen on 2027-01-01 |
| Q4 | Fixed stops or free pins? | Twelve named stops with stored routes | M2a | Default, chosen on 2026-12-29 |
| Q5 | Who moves a signed-in driver's trike? | The server. No GPS | M2b | Default, chosen on 2026-12-30 |
| Q6 | Cookie or JWT for sign-in? | Cookie | M3a | Default, chosen on 2026-12-31 |
| Q7 | Can visitors register? | No. Seeded accounts with sign-in buttons | M3a | Yes, as passengers, with a name and a password. The seeded accounts and their buttons stay beside that. Built in an entry of its own, M3c (chosen on 2026-12-31) |
| Q8 | Admin role and dashboard? | Not in v1.0 | M3a | Default, chosen on 2026-12-31 |
| Q9 | When does cancelling cost money? | From the driver's arrival on: PHP 20, recorded, never collected | M4b | |
| Q10 | What is built to be shown, what is cut first, may v0.5 be shown alone? | The first four showpieces in the [implementation plan](implementation-plan.md#2-goal-and-scope) and the cut order in [milestones](milestones.md#cut-order). Yes, v0.5 may be shown | M0 | "Yes, page design should be a showpiece too" (2026-12-27). So the default holds, and page design is the fifth showpiece, with two working sessions (chosen on 2026-12-28) |
| Q11 | Public repository, licence, a README section about the coding agent? Publish the audit and the original plan too? | Public from the first commit, MIT, yes. No: `docs/audit` and `docs/archive` stay on the owner's computer | M0 | Default, chosen on 2026-12-28 |
| Q12 | May these original requirements go? Price per vehicle type, peak surcharge, promo, ratings, wallet, battery slider, simulated drivers that decline, published images, Swagger page and SQL views, five of the six named patterns (the ride states stay, as a table). And four rules the original guide calls non-negotiable: `xmin` on the driver (now two unique indexes), a unit test in the same commit (now tests first, red), the frozen Domain, the frozen contracts | Yes, all of them | M0 | Yes, all of them (2026-12-28) |
| Q13 | A public demo after v1.0, for about 5 to 12 US dollars a month? | Decide after v1.0 | M10a | |
| Q14 | Which look should the pages have? | Light and calm: pale map, white panel, dark text, one strong colour for the next step and the own trike, large body number, no dark version. The owner picks one of three drafts on the real pages | M4d, second half | |

## 2. Numbers

| Number | Value | Origin |
|---|---|---|
| First 2 km, whole ride, for 1, 2, 3, 4 people | PHP 30, 50, 60, 80 | Tariff (Q2) |
| Each completed extra kilometre, whole ride | PHP 10 | Tariff. It does not say whether per ride or per person (Q3) |
| Night rate | 10% more from 21:00 to before 05:00 city time | Tariff. There it is optional and at most 10%; the app always adds it |
| City time zone | Asia/Manila, shown as "Dagupan time" | Q2 |
| People per ride | 1 to 4 | Tariff |
| Search radius | 3 km, straight line | Original plan. Checked with the stops: none is more than 1.6 km from a stationed regular trike |
| Normal speed of a trike | 20 km/h | Assumption |
| Demo speed | 8 times normal, about 44 m per second | Makes a ride last about two minutes instead of fifteen |
| Time to answer an offer | 20 s | Original plan |
| Simulated driver accepts after | 2 s | Assumption |
| Simulated driver waits at the pickup | 10 s | Assumption, so that "arrived" can be seen |
| Battery reserve | 2 km | Original plan |
| Battery swap level | 10.1 km | Longest ordinary trip (8,013 m, CSI Bonuan to CSI City Mall Lucao) + 2 km, rounded up |
| Seeded charge of each e-trike | 10.2 to 10.6 km, see section 8 | Above the swap level, below the 10.7 km that the shorter trip of the long pair needs (8,740 m + 2 km) |
| Cancellation fee | PHP 20 | Invented (Q9) |
| A ride nobody continues is closed after | 5 minutes | Assumption |
| Background loop | one step per second | Assumption |
| Page asks the server again | map: every 3 s. Who is signed in: every 15 s. Price on the booking page: every minute. Ride and driver page: every 3 s without live connection, every 15 s with it | Assumption |
| Longest time a sign-in lasts | one day | A public site needs this limit, so it holds everywhere |
| Time a trike takes to glide to its new point on the map | 3 s, so that it arrives when the next answer is due | Assumption |
| A click on the map counts for a stop up to this far away | 22 px | Half of the 44 px that a button has (`LOOK-4`) |
| Two clicks on the map count as a double click | less than 500 ms and at most 22 px apart | 500 ms as in Windows, the distance as above |

Demo speed changes driving only. Offers, closing times, the night rate and all clocks use real time. Fares and battery use the real distance.

## 3. Rules

**Stops and routes**
- `STOP-1` There are twelve named stops, at least 450 m apart in a straight line. Two of them, the **long pair**, lie at opposite ends of the city, the other ten between them. One **short pair** with a route of 1 to 2 km is named for browser tests.
- `STOP-2` The route between every ordered pair of stops (132) is stored with its line and its length in whole metres. From a stop to itself the distance is 0.
- `STOP-3` A ride keeps the names and coordinates of its two stops, so later changes to the list do not touch it.

**Movement**
- `MOVE-1` Only the background loop changes positions; the one exception is going online, which puts the trike at the chosen stop. Each second the loop stores, for every trike that is online or has an open ride, its leg (from stop, to stop, start time) and the point that follows from it. A trike that is new or has just gone online has a leg from its stop to the same stop. If the loop cannot move one trike, the fault goes into the log and the others move on. Map, search and live push read only the stored point.
- `MOVE-2` The point is the place on the stored route after (now - start of leg) x demo speed. The stated length of the route counts, and equal parts of its line take equal times: on a route of 1,200 m the trike has done a third of the line after 9 s. At the end of the leg the trike stands at the stop.
- `MOVE-3` Ten trikes are simulated and always online. Four are **stationed**: a regular one at each end of the long pair and at a central stop, and an e-trike at one end of the long pair, the **battery stop**. They wait there and drive back after a ride. The other six (three regular, three e-trikes) drive from stop to stop; three of these never wait between two legs, the others wait 20 s. The next stop follows from the trike's body number and its count of legs, so every run is the same. It is never the stop where the trike stands, and within a day each of the six comes to every stop. The next leg starts with the first step of the loop in which the leg before it and the waiting time are over.
- `MOVE-4` The trike of a signed-in driver stands at the stop where the driver went online, moves only for a ride and then stays where its last leg ends.
- `MOVE-5` A trike that is asked or has a ride starts no other leg. It first finishes the leg it is on. Once the driver has accepted, it takes the stored route to the pickup.
- `MOVE-6` **Approach** = rest of the current leg + stored route from the end of that leg to the pickup.
- `MOVE-7` After a server stop, trikes continue from their stored leg. Missed legs are not made up: a trike whose leg has ended meanwhile stands at its end, and its next leg starts there.

**Fare**
- `FARE-1` Price = first 2 km by number of people + PHP 10 for each completed extra kilometre. Both vehicle types cost the same.
- `FARE-2` The night rate adds 10% of that sum if the moment of booking, in city time, is 21:00 or later or before 05:00. As long as nothing is booked, the moment counts in which the price is asked for. With this tariff every result is a whole peso.
- `FARE-3` Only the server calculates prices. Distances are whole metres, money is decimal.
- `FARE-4` The price parts are stored with the ride at booking and never recalculated.
- `FARE-5` Every page that shows the passenger a price shows its parts, and at night "Dagupan time 22:40, night rate +10%".

**Booking**
- `BOOK-1` The request has four fields: pickup, drop-off, vehicle type (any, regular, e-trike), number of people. Anything else in it is ignored.
- `BOOK-2` A passenger has at most one open ride. A second booking gets 409 with the id of the open one.
- `BOOK-3` Suitable drivers are online, have no open ride, drive the right type, have enough seats and stand within the search radius of the pickup.
- `BOOK-4` Order: signed-in people first (setting `Demo__PeopleFirst`, labelled on the page), then the shortest approach, then the body number.
- `BOOK-5` The first suitable driver is asked inside the booking request. The answer is a ride in Requested, or in NoDriverAvailable if nobody is suitable.
- `BOOK-6` The database refuses a second open ride for the same driver or passenger. After such a refusal, and again before NoDriverAvailable is stored, the server looks for the passenger's open ride. If there is one, `BOOK-2` applies. If not, the next driver is tried.

**Offers**
- `OFFER-1` An offer is open for 20 s on the server's clock. At 19 s accepting works, at 20 s it is refused.
- `OFFER-2` After a decline or silence the search runs again and the next suitable driver is asked, or the one after if a booking has just taken that driver. Whoever is on the ride's list of skipped drivers is not considered again. When nobody is left, the ride ends as NoDriverAvailable.
- `OFFER-3` Silence sets a signed-in driver offline, never a simulated one.
- `OFFER-4` Simulated drivers accept once the stored offer is 2 s old, even if it ran out during a server stop.
- `OFFER-5` Going online or offline during an open offer or ride gets 409. Signing out, also by signing in as somebody else, always works and sets the driver offline; an open offer then runs out, an open ride falls under `CLOSE-1`.
- `OFFER-6` The ride keeps a list of skipped drivers with approach and reason: too little charge (with charge left and needed; not if the driver stands behind the asked one in the order of `BOOK-4`), declined, no answer.
- `OFFER-7` A **test request** is a ride booked by an invented passenger who belongs to one driver account. It starts at the stop where the trike stands or its current leg ends, fits its charge and is offered only to the driver who asked for it. Decline or silence ends it as NoDriverAvailable.

**Battery**
- `BATTERY-1` An e-trike is asked only if charge >= approach + trip + 2 km.
- `BATTERY-2` Completing a ride lowers the charge by approach + trip, in the same save. Nothing else uses charge (simplification).
- `BATTERY-3` If less than the swap level is left then, the battery is swapped: the charge returns to its seeded value. So after every ride an e-trike can take any ordinary trip that starts where it stands.

**Ride steps, cancelling, closing**
- `STEP-1` "Arrive" is possible only when the trike has reached the pickup, "complete" only when it has reached the drop-off. A simulated driver arrives and completes at once and starts 10 s after arriving.
- `CANCEL-1` Only the passenger can cancel, and only until the ride has started. Free in Requested and Matched, PHP 20 in DriverArrived. The fee is recorded, never collected, and labelled as invented.
- `CANCEL-2` The request carries the fee the page showed. If the fee has risen since, the answer is 409 with the new fee and nothing is cancelled.
- `CLOSE-1` If a signed-in driver, or one who has signed out since, leaves the next step undone for 5 minutes after it became possible, the ride is closed as Cancelled without a fee and the driver goes offline. Arrive becomes possible when the trike reaches the pickup, or on accepting if it already stands there; start on arriving; complete at the drop-off. Time while the server was down counts.

**Access**
- `ACCESS-1` Every route needs sign-in unless section 5 says public. The wrong role gets 403. Another person's ride gets 404.
- `ACCESS-2` No GET changes data. Errors are ProblemDetails with a short `code`.
- `ACCESS-3` The passenger sees the driver's name and body number only once the ride has been matched, and never those of a skipped driver.
- `ACCESS-4` One browser holds one person. Signing in as somebody else replaces the first person; other tabs then say who is signed in. For this a page asks the server in the interval of section 2, and at once when its tab becomes visible.
- `ACCESS-5` A visitor can create an account with a name and a password, without an e-mail address, and sign in with it again later. It is always the account of a passenger, whatever else the request says, because a driver needs a trike.
- `ACCESS-6` The sign-in is a cookie with the name `trikego`. Scripts cannot read it (HttpOnly), a request that starts on another website does not carry it (SameSite=Strict), and over HTTPS it is Secure. It is gone after signing out and after closing the browser. One day after signing in it no longer counts, however much it was used. The keys for it lie in the container of the app, so after `docker compose down` everybody signs in again.

**Live updates**
- `LIVE-1` The server sends two messages, only to the passenger and the driver of a ride (the asked driver counts, and so does the one whose offer has just ended): `rideChanged` (ride id) after each saved change of the ride and when its trike starts or ends a leg, and, from Matched on, `trikeMoved` (ride id, point, seconds to arrival) once a second while the trike drives. After the ride has ended only the last `rideChanged` is sent.
- `LIVE-2` `rideChanged` only means "read the ride again". All commands go over HTTP.
- `LIVE-3` Pages read at once on connecting and when their tab becomes visible, and keep asking in the intervals of section 2.

**Page design**
- `LOOK-1` Every page is one panel and one map. From 768 px width on, the panel stands left of the map and is 400 px wide. Below that it stands under the map, and the map keeps at least a third of the height. The two never overlap, only the panel scrolls, and nothing scrolls sideways. A dialog takes the place of the panel and does not darken the map; on the phone the panel then fills two thirds of the height. So nothing ever covers the OpenStreetMap credit or "invented data". The credit stands in the lower right corner of the map and "invented data" right above it, because side by side they do not fit into a narrow map. The map is made once and stays when the page changes. In the page source the panel comes first. Checked at two sizes: phone, 390 x 664 px (page area of an iPhone 14), and computer, 1,280 x 720 px (a small window).
- `LOOK-2` One thing first. Every page state has one heading that says what is happening, at most one large figure (price, time, charge or body number) and at most one main button, the next step. Section 6 names them. Heading and figure are the largest texts in the panel, and no other button has the colour of the main button. All three are visible without scrolling at both sizes, and the main button keeps its place while data load. After a button has sent a command or changed the panel, the buttons of the panel rest until half a second after the answer or the change, and its fields do so for mouse and finger. So a second tap never presses the next one too. Charge left and needed, "why this driver" and "live" can be read without a click.
- `LOOK-3` There is one look, a light one. Every colour, font, corner, shadow and duration has a name in `client/src/theme.css`. Tailwind's own colours are switched off there, and no other file under `client/src` holds a colour value. Fonts, icons and pictures, except the map tiles, come from the app itself.
- `LOOK-4` Text has a contrast of at least 4.5:1, large text 3:1 (WCAG 2.2, level AA), and a solid background, also on the map. Every button and field is at least 44 x 44 px, the map's zoom buttons too, and shows a ring of at least 2 px when the keyboard reaches it. When the button that has the focus goes away, the heading of the panel gets it, so that the next Tab leads to the first button of the panel and not to the map. Excepted from size and ring are links inside a sentence, the map credit, and the markers, because the lists do the same job. Nothing is said by colour alone.
- `LOOK-5` The map shows what matters now. From Matched until the ride ends it shows only the trike of this ride, and on the driver's pages always only the driver's own; otherwise it shows all trikes. It never mixes the two, or one trike would be drawn twice. The map starts with the whole city in view, all twelve stops and all stored routes, so that no trike drives out of the picture or under one of the map's own signs. Where the map is too low for that, as on a small phone held sideways, the city still gets half of its height. It returns to that when start, booking or `/driver` opens. When a page comes to Matched or DriverArrived, also by a reload, the map zooms to fit this trike, its line and the pickup; when it comes to InProgress, this trike, its line and the drop-off. Trike and stop then lie at least 24 px from the edge and clear of the zoom buttons, the credit and "invented data", and the map zooms no closer than step 16, where a phone shows about 900 m. Apart from that only the visitor moves the map.
- `LOOK-6` Only three things move by themselves: trikes glide from one point to the next (section 2), the map takes a new view (`LOOK-5`), and the panel fades to a new state. The last two take at most 300 ms and never delay a button. If the visitor's system asks for less motion, nothing glides, slides or fades: trikes jump to their next point, and the map jumps to its new view.
- `LOOK-7` On the map a stop is a dot with its name, and a trike has one of two shapes, one for regular trikes and one for e-trikes. Trikes at a stop stand side by side above it. A driving trike lies with its middle on its point. A name appears only where it covers no other name, no stop, not the place right above a stop, where trikes stand, and none of the map's own signs (zoom buttons, credit, "invented data"); otherwise the stop is only a dot. Trikes are drawn over names (exception: `LOOK-8`). For screen readers every marker is an image with a name: the name of the stop, "Regular trike" or "E-trike".
- `LOOK-8` On the booking page a click on the map chooses a stop: the one whose name is hit, otherwise the nearest one within the distance of section 2. The two lists in the panel show the same choice. The first click sets the pickup, the second the drop-off, and the third starts again with the pickup. If one of the two has been chosen in its list, the click sets the other one. As long as one is missing, a click on the one that is chosen changes nothing, and a double click (section 2), which also zooms the map, counts once. The pickup is a filled dot and the drop-off a filled square. On this page the trip matters most, so both lie with their names over the trikes and the other stops, and their names find their place before all others (`LOOK-7`). Once there is a price, the line of the trip connects the two. The lists in the panel carry the same two signs. For screen readers the images are called "Pickup: " or "Drop-off: " with the name of the stop, and the line is called "Trip".

## 4. Ride states

Open: Requested, Matched, DriverArrived, InProgress. Final: Completed, Cancelled, NoDriverAvailable.

| From | To | Command | Who | Condition | Fee |
|---|---|---|---|---|---|
| - | Requested | book | passenger | a suitable driver was found and is asked | |
| - | NoDriverAvailable | book | passenger | nobody is suitable | |
| Requested | Requested | decline, or time over | asked driver, loop | the next suitable driver is asked | |
| Requested | NoDriverAvailable | decline, or time over | asked driver, loop | nobody is left | |
| Requested | Matched | accept | asked driver | before the deadline (simulated: `OFFER-4`) | |
| Requested, Matched | Cancelled | cancel | passenger | `CANCEL-2` | none |
| Matched | DriverArrived | arrive | driver of the ride | trike at the pickup | |
| DriverArrived | Cancelled | cancel | passenger | `CANCEL-2` | PHP 20 |
| DriverArrived | InProgress | start | driver of the ride | | |
| InProgress | Completed | complete | driver of the ride | trike at the drop-off | |
| Matched, DriverArrived, InProgress | Cancelled | close | loop | `CLOSE-1` | none |

Every other combination is refused and changes nothing: with 403 or 404 if the person may not give the command (`ACCESS-1`), otherwise with 409. If two changes of a ride meet, the one saved first counts. The other request gets 409 with the code of its route (`fee-changed` only if the fee has risen, otherwise `wrong-state`; `offer-closed` for accept and decline), and the page reads the ride again.

## 5. Routes

The access test reads this table. A route without a row turns it red, and so does a row without a route once its milestone is done (one constant in the test names the last finished entry). Rows that name no single route are checked by their answer. In Development mode only there is also `GET /openapi/v1.json`; tests and compose run in Production mode.

| Route | Who | Refusals besides 401, 403 and 404 | From |
|---|---|---|---|
| any page address, page files | public | | M1 |
| `GET /health` (one word, no details) | public | 503 without database, after 5 seconds at the latest | M1 |
| `GET /api/about` (`name`, `version`) | public | | M1 |
| unknown path under `/api` or `/hubs`, missing file | public | always 404 `not-found`, never the page | M1 |
| `GET /api/stops` (of every stop `id`, `name`, `point`) | public | | M2a |
| `GET /api/map/trikes` (of every online trike `id`, `type`, `point`) | public | | M2a |
| `POST /api/auth/login` (`userName`, `password`) | public | 401 `wrong-name-or-password` | M3a |
| `GET /api/auth/me` | public | 204 when nobody is signed in | M3a |
| `POST /api/auth/logout` | signed in | | M3a |
| `POST /api/auth/register` | public | 400 and 409; M3c adds their codes before its tests are written | M3c |
| `GET /api/fares/estimate` (`pickup`, `dropOff`, `people`) | passenger | 400 `unknown-stop`, `same-stop`, `people-out-of-range`, looked for in this order | M3b |
| `POST /api/rides` | passenger | 400 as above and `unknown-type`, 409 `ride-already-open` | M4a |
| `GET /api/rides/current` | passenger | 204 without open ride | M4a |
| `GET /api/rides/{id}` | passenger and driver of the ride, also afterwards | | M4a |
| `/hubs/rides` with its `/negotiate` | signed in | | M5 |
| `POST /api/rides/{id}/cancel` | passenger of the ride | 409 `fee-changed`, `wrong-state` | M6 |
| `GET /api/driver/current` | driver | | M7a |
| `POST /api/driver/online` (stop) | driver | 400 `unknown-stop`, 409 `driver-busy` | M7a |
| `POST /api/driver/offline` | driver | 409 `driver-busy` | M7a |
| `POST /api/driver/rides/{id}/accept`, `POST /api/driver/rides/{id}/decline` | asked driver | 409 `offer-closed` | M7a |
| `POST /api/driver/rides/{id}/arrive`, `POST /api/driver/rides/{id}/start`, `POST /api/driver/rides/{id}/complete` | driver of the ride | 409 `not-there-yet`, `wrong-state` | M7b |
| `POST /api/driver/test-request` (no body) | driver | 409 `driver-not-ready` unless online and free | M7b |
| `GET /api/rides` (own finished rides) | passenger | | M9, optional; delete this row if it is not built |

A path whose last part contains a dot counts as a file. Where somebody must be signed in and nobody is, the answer is 401 `not-signed-in`, for the wrong role 403 `wrong-role`. A refusal without a code of its own says `bad-request`, for example 400 for a sign-in without a password. An unexpected fault gets 500 `server-error`, without details. `/health` is made for programs, so its 503 is the one error that is no ProblemDetails (`ACCESS-2`). The version starts at 0.1.0.

**Stops and trikes** (`GET /api/stops`, `GET /api/map/trikes`): a `point` is `latitude` and `longitude` in degrees. `type` is `regular` or `e-trike`. The `id` of a trike on the map is drawn at random when the trike is created and then never changes. Neither the answer nor its order says anything about driver, body number or charge.

**Who is signed in** (`POST /api/auth/login`, `GET /api/auth/me`): `id`, `name` as pages show it, and `role`, which is `passenger` or `driver`.

**The price of a trip** (`GET /api/fares/estimate`): asked with the `id` of both stops and the number of people. The answer has `metres` and `line` of the stored route, the line as a list of points; `price` with the amounts `first` (the first 2 km), `extra`, `night` and `total` in pesos, and with `extraKilometres` (how many are charged) and `nightPercent` (0 by day); and `cityTime`, the city time that has decided about the night rate, for example `22:40`.

**The ride response** (`GET /api/rides/{id}`, also the answer to booking and to `/api/rides/current`): id; state; stops; wished vehicle type; number of people; trip in metres and its line; price parts, total, city time of booking (M4a). Time of each step; from Matched on name, body number, vehicle type and "simulated"; from then until the ride ends also the trike's point, in Matched and InProgress the seconds to arrival in the viewer's time until the trike is there (also before it sets off) and, while it drives, the line of its leg and whether that is still an earlier leg (M4b). Fee for cancelling now, afterwards the recorded fee and who ended the ride; why this driver was asked (approach, people first or not); skipped drivers with vehicle type, approach and reason, without name, body number or id (M6). Closing time from the moment the person's next step is possible (M8).

**The driver's response** (`GET /api/driver/current`): offer or ride (with its id), otherwise waiting or offline (with the reason: signed off, missed request, abandoned ride); vehicle type, charge and the trike's point; for an offer the seconds left, both stops, approach and trip, people, price and the passenger's display name (M7a).

## 6. Pages

Size and layout: `LOOK-1`. **Bold** marks what comes first in a state (`LOOK-2`): the heading in quotation marks, the large figure and the main button. Every page also has five shared states. Loading and error (a notice with "try again") keep the heading and the main button of the page. A page that has no heading yet, such as the ride page after a reload, says **"One moment"**, or **"That did not work"** with **try again** as its main button. The other three fill the panel, and their heading gets the focus, so that a screen reader reads it and the next Tab leads to the button: **"You are now signed in as ..."** with **continue**, which leads to that person's own page; after an expired session **"Please sign in again"** with **sign in**, which leads back to the same page; and **"This ride was not found"** with **a button for the person's own page**. Until somebody has a page of their own (passengers from M3b on, drivers from M7a on), the start page takes its place. Somebody with an open ride who opens `/book` or, from M7b on, `/driver` is sent to that ride. An address that belongs to no page shows the start page. Each milestone adds its own rows before its tests are written; the driver rows below are only the minimum.

```
computer                                phone
+---------------+-------------------+   +------------------+
| Your trike is |                   |   |       map        |
| on its way    |                   |   | (a third or more)|
| 1 min 40 s    |        map        |   |           credit |
|               |                   |   +------------------+
| driver card,  |                   |   | Your trike is    |
| steps, price  |                   |   | on its way       |
| (scrolls)     |                   |   | 1 min 40 s       |
|               |                   |   | driver card, ... |
| [ button ]    |            credit |   | [ button ]       |
+---------------+-------------------+   +------------------+
```

From M4d on the look test reads this table as the access test reads section 5: a row without a case turns it red once the first entry in its last column is finished. A row with several states needs a case for each. A case is the real page fed with an example answer, so nobody has to play a ride to see it. The shared states have a case too. The rows "all ride states" and "Passenger opens `/driver`, or driver opens `/book`" need none, because they name no state of their own.

| Page and state | Shows | Buttons | From |
|---|---|---|---|
| Start `/` | **"Book a tricycle in Dagupan"**, one sentence that this is a demo with invented people, name and version of the app in small print; map with stops and all trikes that are online (`LOOK-7`), OpenStreetMap credit, "invented data", from M2b on "invented data, time-lapse x8". "One moment" in small print while something is still loading; asking again for the trikes or for the person does not count. If stops, trikes, version or the answer who is signed in do not come, or if signing in or out fails, one notice says "That did not work", and the map stays, with the trikes of the last answer. The notice goes away by itself once the missing answer comes | Try again, only after a failure; it asks again only for what is missing, and repeats a sign-in or sign-out that has failed. **Sign in as passenger** (M3a, `passenger1`), as driver with a regular trike or an e-trike (M7a), or with an account of their own (M3c). Signing in leads to `/book` (from M3b on) or `/driver`, after an expired session back to the same page. A signed-in person sees **a button for that page** ("Choose a trip" for a passenger), "Signed in as ..." and "sign out" | M2a |
| Create an account, or sign in with it (M3c completes this row before its tests are written) | **"Create your account"** or **"Sign in"**; name and password, and the advice not to take a password that is used elsewhere | **Create account** or **sign in** | M3c |
| Booking `/book` | **"Where to?"**; the stop lists "Pickup" and "Drop-off" and the number of people, at first 1, all before the map in keyboard order; clicks on the map as in `LOOK-8`; vehicle type with "any" preselected (M6). The place of the large figure is never empty. As long as a stop is missing it says "Choose pickup and drop-off, in the lists or on the map", for the same stop twice "Pickup and drop-off are the same stop", and while the price is on its way "One moment". Then it shows the **total price**, such as "PHP 66", and with it come the price parts ("First 2 km, 2 people", "1 extra km", and at night as in `FARE-5`), the length of the trip in metres and its line on the map. The place of the parts stays free while a price is on its way, so that the map keeps its size on a phone (`LOOK-5`), and "try again" stays where it is while the page asks again. The page asks again in the interval of section 2 and when its tab becomes visible; meanwhile the old price stays. When an answer does not come, the place says "No price right now", because the old price may have changed. Then, and when stops, trikes or the answer who is signed in do not come or signing out fails, the notice of the start page appears. At the end "Signed in as ..." and "sign out". Whoever is not signed in as a passenger sees the start page here | Try again, only after a failure. **Book** (M4b) | M3b |
| Ride `/ride/{id}`, Requested | **"Searching"** | Cancel (M6) | M4c |
| Matched | **"Your trike is on its way"**, **time to arrival**; driver card, own trike on the map; "finishing a trip nearby first" if so | Cancel (M6) | M4c |
| DriverArrived | **"Your trike is here"**, **body number** | Cancel, PHP 20 (M6) | M4c |
| InProgress | **"On the way to {drop-off}"**, **time to arrival**; own trike on the map | | M4c |
| Completed | **"Pay cash to the driver"**, **total**; receipt with the price parts | **Book again** | M4c |
| Cancelled | **"You cancelled this ride"**, or who else ended it; **fee**, or "no fee" (M6) | **Book again** | M4c, M6 |
| NoDriverAvailable | **"No trike can come"**; reason, for example "no e-trike has enough charge: 8.4 km left, 11.1 km needed" | **Book again**; if one type was asked for, **Book any trike instead** (M6) and a quiet "Book again" | M4c, M6 |
| all ride states | Steps with times; while the ride is open, the price with its parts (M4c). The word "live" or "polling" (M5). "Why this driver": why this one was asked, who was skipped and why, with names only as `ACCESS-3` allows; the line "signed-in drivers are asked first in this demo" when it applies (M6) | | M4c, M5, M6 |
| Driver `/driver`, offline | **"You missed a request"**, or another reason | **Go online** at a stop (one preselected) | M7a |
| waiting | **"Waiting for a request"**, **charge** of an e-trike; map with own trike | Go offline; **send me a test request** (M7b) | M7a |
| offer (dialog, also over a finished ride) | **"{pickup} to {drop-off}"**, **seconds left**, counting down; approach, price, people, passenger's name. Esc does not close it (`closedby="none"`; a browser without it opens the dialog again). Too late or withdrawn (409 or 404): "This offer is no longer open" | **Accept**, decline | M7a |
| Driver's ride `/driver/ride/{id}` | **"On the way to {pickup}"** and a heading for each later step, **time until the next step is possible** ("in 25 s"); map with route, "your trike drives by itself in this demo"; at the end **"Cash to collect"** and **total**, also after a reload | **Arrived**, **start**, **complete**, one at a time; at the end **back to waiting** | M7b |
| bad endings for the driver | **"The passenger has cancelled"**, or: missed, too late, closed by the timer | **Back to waiting**, or **go online** | M8 |
| Passenger opens `/driver`, or driver opens `/book` | Sent to their own page | | M7a |

## 7. Worked examples

**Signed off** by the owner on 2026-12-31, after comparing the tariff in section 2 with page 3 of the [ordinance](https://sp.dagupan.gov.ph/wp-content/uploads/2026/01/O2355-2025.pdf#page=3), a scan. The second list there, "Special Hire", is the right one, because it covers rides "by passenger request". The tests use exactly these examples.

**Fares** (checked by two independent calculations)

| Distance | People | Booked at (city time) | First 2 km | Extra km | Night | Total PHP |
|---|---|---|---|---|---|---|
| 1,500 m | 1 | 14:00 | 30 | 0 | 0 | **30** |
| 2,000 m | 1 | 14:00 | 30 | 0 | 0 | **30** |
| 2,800 m | 1 | 14:00 | 30 | 0 | 0 | **30** |
| 2,999 m | 1 | 14:00 | 30 | 0 | 0 | **30** |
| 3,000 m | 1 | 14:00 | 30 | 10 | 0 | **40** |
| 4,200 m | 1 | 14:00 | 30 | 20 | 0 | **50** |
| 5,000 m | 2 | 14:00 | 50 | 30 | 0 | **80** |
| 3,500 m | 3 | 14:00 | 60 | 10 | 0 | **70** |
| 2,000 m | 4 | 14:00 | 80 | 0 | 0 | **80** |
| 2,800 m | 1 | 20:59 | 30 | 0 | 0 | **30** |
| 2,800 m | 1 | 21:00 | 30 | 0 | 3 | **33** |
| 3,900 m | 2 | 23:30 | 50 | 10 | 6 | **66** |
| 5,000 m | 4 | 04:59 | 80 | 30 | 11 | **121** |
| 5,000 m | 4 | 05:00 | 80 | 30 | 0 | **110** |

**Battery**

| Approach | Trip | Needed | Charge | Result |
|---|---|---|---|---|
| 3.0 km | 2.8 km | 7.8 km | 7.8 km | asked; after the ride 2.0 km are left, so the battery is swapped |
| 3.0 km | 2.8 km | 7.8 km | 7.7 km | skipped, 7.7 km left, 7.8 km needed |
| 3.0 km | 2.8 km | 7.8 km | 5.0 km | skipped (the original rule would have sent this trike) |
| 0.6 km rest of leg + 1.1 km | 2.8 km | 6.5 km | 6.5 km | asked |

**Cancelling**

| State | Passenger cancels | Driver or stranger tries |
|---|---|---|
| Requested, Matched | free | 403 or 404 |
| DriverArrived | PHP 20 | 403 or 404 |
| InProgress, Completed, Cancelled, NoDriverAvailable | 409 | 403 or 404 |

## 8. Demo data

- Stops, routes, fleet and tariff stand in the folder `data`. Each file names its date, its source and its licence. The tables below name the same stops and trikes, section 2 the same tariff.
- The ordinance says more than the app uses: a discount of 20% for senior citizens, people with disabilities and students who show an ID, PHP 10 for luggage of 50 kg or more, and the option of fixed fares between zones. The demo ignores that, and the README says so.
- Simulated drivers: ten, as in `MOVE-3`. Regular trikes have four seats, e-trikes four, one roaming e-trike three.
- The two trikes for people belong to the fleet from the first start on. They stand offline at the central stop until `driver1` or `driver2` goes online.
- For people: the five accounts in the last table of this section. Their password is published in the README. Fixed ids. Created only when the setting `Demo__SeedAccounts` is on. Like `Demo__PeopleFirst` it is on in the compose file and in the launch profile that `dotnet watch` uses, and off by default.
- Simulated drivers, and the invented passenger of each driver account, have no password.
- Accounts that visitors create (`ACCESS-5`) stand only in the database. Starting over with an empty one deletes them.
- All names, body numbers and charges are invented, and the README says so. Whether e-trikes run in Dagupan was not checked.
- The stored routes and the road points of the stops come from OpenStreetMap and stay under its licence, ODbL 1.0, not under MIT (Q11). Their files and the README say so and link to that licence.
- The routes are car routes. About two thirds of their length lies on numbered national roads, where real tricycles are reportedly not allowed. The demo ignores that, and the README says so.

| Stop | Role |
|---|---|
| Tondaligan Beach | north end of the long pair, battery stop |
| MacArthur Park | |
| CSI Bonuan | |
| Decena General Hospital | |
| Region 1 Medical Center | |
| Victory Liner Terminal | central stop, start of the short pair |
| PIMSAT University | |
| City Mall Mayombo | |
| Caranglaan Church | |
| University of Luzon | end of the short pair, 1.1 km from its start |
| Magsaysay Fish Market | |
| CSI City Mall Lucao | south end of the long pair |

| Body number | Type | Seats | First stop | Task | Charge |
|---|---|---|---|---|---|
| 101 | regular | 4 | Tondaligan Beach | stationed | |
| 102 | e-trike | 4 | Tondaligan Beach | stationed | 10.4 km |
| 103 | regular | 4 | CSI City Mall Lucao | stationed | |
| 104 | regular | 4 | Victory Liner Terminal | stationed | |
| 105 | regular | 4 | MacArthur Park | roaming, never waits | |
| 106 | regular | 4 | PIMSAT University | roaming, waits 20 s | |
| 107 | regular | 4 | Magsaysay Fish Market | roaming, waits 20 s | |
| 108 | e-trike | 4 | Decena General Hospital | roaming, never waits | 10.2 km |
| 109 | e-trike | 3 | Region 1 Medical Center | roaming, never waits | 10.6 km |
| 110 | e-trike | 4 | Caranglaan Church | roaming, waits 20 s | 10.3 km |
| 111 | regular | 4 | Victory Liner Terminal | offline, for `driver1` | |
| 112 | e-trike | 4 | Victory Liner Terminal | offline, for `driver2` | 10.5 km |

| Account | Name on the pages | Role |
|---|---|---|
| `passenger1` | Ana S. | passenger |
| `passenger2` | Ben T. | passenger |
| `passenger3` | Lea V. | passenger |
| `driver1` | Edgar P. | driver, regular trike |
| `driver2` | Tess R. | driver, e-trike |

**What M2a must prove about the data:** every stop has a stationed regular trike within the radius and at least one trike outside it. The two trips of the long pair need more than any e-trike holds; all other 130 trips can be done from the swap level. Every seeded charge lies above the swap level. The short pair starts outside the radius of the battery stop. At the battery stop the regular trike has the lower body number, so "any" takes it and the e-trike stays.

## 9. Only for a public site (M10a and M10b)

Nothing here is needed for v1.0, which holds invented data on one machine.

- HTTPS only. Cookie Secure, HttpOnly, SameSite=Strict. Forwarded headers trusted only from the host. No stack trace in errors.
- While `Demo__SeedAccounts` is off, the app refuses to start with the database password from the repository. The database cannot be reached from outside. Secrets live at the host.
- Cookie keys are stored, so visitors stay signed in after a redeploy. Deleting the stored keys and restarting the app signs everybody out, should a cookie be stolen.
- Exactly one app instance. The host starts it again after a crash.
- Published demo logins do not exist. Each visitor gets a throwaway account for either role, with a total cap, and it is deleted within two days.
- M10a: nobody can create an account (`ACCESS-5`), because that trial is only for invited people. Whether M10b opens this again is asked there.
- M10a: "people first" is off. M10b: the normal search leaves signed-in drivers out; they get only their own test requests.
- Limits on sign-in and account creation per real client address. A hard spending limit at the host, or a fixed monthly price.
- A free service outside the host asks `/health` regularly and mails the owner when it fails. Logs have a size limit. Nothing is backed up: if the database is lost, the next start creates the fleet and the invited accounts again, and visitors get new ones.
- A content security policy that allows only the app and the map tiles, and still sends the Referer that the tile server asks for.
- With real positions (not planned) the map route would need sign-in, and HTTPS and consent would be required.
