Check the current entry (see CLAUDE.md). Change nothing.
1. Stop a running `dotnet watch`. Run the server tests, the client tests and the production build of the client.
2. Run `docker compose down -v` and `docker compose up --build -d`, wait for /health, run the browser tests.
3. Walk through the new pages once with the browser tool, at both sizes of LOOK-1. Do not drag or
   zoom the map while doing so: the tile rules forbid programs that do.
4. Report each point under "Accepted when" as MET or NOT MET, with the test name or what you saw.
5. List every difference between docs/spec.md and the code.
