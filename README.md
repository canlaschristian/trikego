# TrikeGo

A demo of a ride-hailing app for tricycles, the motorcycles with a sidecar that serve as taxis in many towns of the Philippines. This is a portfolio project: the people and rides in it are invented.

**Under construction.** So far one command starts the database and the app, and a first page shows an answer from the server. What comes next is in the [milestones](docs/milestones.md); how the app will behave is in the [specification](docs/spec.md).

## Start

You need Git and Docker with Compose, for example [Docker Desktop](https://www.docker.com/products/docker-desktop/), and nothing else. Clone this repository, open a terminal in its folder and run:

```bash
docker compose up --build
```

Then open <http://localhost:8080>. The first start downloads about 800 MB. Its log shows one error about `__EFMigrationsHistory`, which is normal: the app asks for this table before it creates it.

| If you want to | then |
|---|---|
| use another port, because 8080 is taken | `APP_PORT=8081 docker compose up --build`, in PowerShell `$env:APP_PORT = 8081; docker compose up --build` |
| stop | press Ctrl+C, or run `docker compose down` in the same folder |
| start over with an empty database | `docker compose down -v`, then start again |

The app and the database can be reached only from your own computer. The password of the database stands in this repository on purpose: it protects nothing but invented data.

The database image exists only for x86 processors. On a computer with an ARM processor, such as a newer Mac, Docker emulates it; nobody has tried that with this project yet.

## Licence

[MIT](LICENSE)
