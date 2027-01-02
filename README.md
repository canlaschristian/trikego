# TrikeGo

A demo of a ride-hailing app for tricycles, the motorcycles with a sidecar that serve as taxis in many towns of the Philippines. This is a portfolio project: the people and rides in it are invented.

**Under construction.** So far one command starts the database and the app, and the start page shows a map of Dagupan with twelve stops and ten trikes. Six of them drive from stop to stop by themselves, the other four wait at theirs. One click signs you in as a passenger. Then you choose pickup, drop-off and the number of people, in lists or on the map, and see what the trip costs. There is no button to book it yet. What comes next is in the [milestones](docs/milestones.md); how the app will behave is in the [specification](docs/spec.md).

## Start

You need Git and Docker with Compose, for example [Docker Desktop](https://www.docker.com/products/docker-desktop/), and nothing else. Clone this repository, open a terminal in its folder and run:

```bash
docker compose up --build
```

Then open <http://localhost:8080>. The first start downloads about 800 MB. Its log shows one error about `__EFMigrationsHistory`, which is normal: the app asks for this table before it creates it. Two warnings about keys are normal too: the keys of the sign-in cookies stay in the container on purpose.

| If you want to | then |
|---|---|
| use another port, because 8080 is taken | `APP_PORT=8081 docker compose up --build`, in PowerShell `$env:APP_PORT = 8081; docker compose up --build` |
| stop | press Ctrl+C, or run `docker compose down` in the same folder |
| start over with an empty database | `docker compose down -v`, then start again |

The app and the database can be reached only from your own computer. The password of the database stands in this repository on purpose: it protects nothing but invented data.

The database image exists only for x86 processors. On a computer with an ARM processor, such as a newer Mac, Docker emulates it; nobody has tried that with this project yet.

## Sign in

The start page has a button that signs you in as a passenger, with nothing to type. These invented accounts exist:

| Account | Password | Name | Role |
|---|---|---|---|
| `passenger1` | `Trike-demo-1` | Ana S. | passenger, the one behind the button |
| `passenger2` | `Trike-demo-1` | Ben T. | passenger |
| `passenger3` | `Trike-demo-1` | Lea V. | passenger |
| `driver1` | `Trike-demo-1` | Edgar P. | driver of a regular trike |
| `driver2` | `Trike-demo-1` | Tess R. | driver of an e-trike |

- The password is published on purpose, like the one of the database: it protects nothing but invented data.
- One browser holds one person. If you want to be a second person at the same time, open a private window.
- The page has no form for the other four accounts yet. Until then only a program can use them, with `POST /api/auth/login`.
- After `docker compose down` everybody has to sign in again.

## What is real here, and what is not

- **Real:** the city, its streets, the twelve places that serve as stops, and the fares, which follow the list "Special Hire" in the city's [Ordinance 2355-2025](https://sp.dagupan.gov.ph/wp-content/uploads/2026/01/O2355-2025.pdf#page=3). The project has no connection with the city or these places. Your browser loads the map pictures from openstreetmap.org.
- **Invented:** all drivers, body numbers and battery charges. Whether e-trikes run in Dagupan was not checked.
- **Simplified:** the trikes drive on car routes, eight times as fast as a real one. About two thirds of the length of these routes lies on numbered national roads, where real tricycles are reportedly not allowed. The demo ignores that. It also ignores what else the ordinance says: 20% off for senior citizens, people with disabilities and students who show an ID, PHP 10 for luggage of 50 kg or more, and fixed fares between zones. At night the ordinance allows up to 10% more; the demo always adds 10%.

## Licence

The code is under the [MIT licence](LICENSE).

The positions of the stops and the routes between them, in `data/stops.json` and `data/routes.json`, are not. They are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/), and were fetched once from the public server of [OSRM](https://project-osrm.org).
