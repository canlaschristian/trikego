#!/usr/bin/env bash
# The acceptance points that need the whole stack, started with the command from the README.
# The CI job "stack" runs this. By hand, in Git Bash: bash tests/stack/check.sh
# It starts over with an empty database: the data of a stack that runs here are deleted.
# Afterwards the stack keeps running, so that one can look at it. "docker compose down" stops it.
set -uo pipefail
cd "$(dirname "$0")/../.."

export APP_PORT="${APP_PORT:-8080}"
app="http://127.0.0.1:$APP_PORT"
log="$(mktemp)"
failures=0

expect() { # name, expected, actual
  if [ "$2" = "$3" ]; then
    echo "ok    $1"
  else
    echo "FAIL  $1: expected \"$2\", got \"$3\""
    failures=$((failures + 1))
  fi
}

give_up() { # reason
  echo "FAIL  $1"
  tail -n 40 "$log"
  exit 1
}

# 5 seconds are the limit of the spec for /health. Everything else is faster anyway.
status() { curl --silent --output /dev/null --write-out '%{http_code}' --max-time 5 "$app$1"; }
code() { curl --silent --max-time 5 "$app$1" | sed -n 's/.*"code":"\([^"]*\)".*/\1/p'; }

wait_for_health() { # seconds
  local end=$((SECONDS + $1))
  until [ "$(status /health)" = 200 ]; do
    [ "$SECONDS" -lt "$end" ] || return 1
    sleep 1
  done
}

# Runs the README's command in the background and waits for /health. The clock starts when the app's
# container exists, because compose creates it as soon as all images are built.
start_as_in_the_readme() { # name
  $start_command >> "$log" 2>&1 &
  local compose=$!
  until [ -n "$(docker compose ps --all --quiet app 2>> "$log")" ]; do
    kill -0 "$compose" 2> /dev/null || give_up "$1: the command ended by itself"
    sleep 1
  done
  wait_for_health 120 || give_up "$1: no 200 from /health within 120 seconds"
  echo "ok    $1"
}

# Whether the trikes on the public map are somewhere else three seconds later.
trikes_move() {
  local before after
  before="$(curl --silent --max-time 5 "$app/api/map/trikes")"
  sleep 3
  after="$(curl --silent --max-time 5 "$app/api/map/trikes")"
  if [[ "$before" != '[{'* || "$after" != '[{'* ]]; then
    echo "no answer"
  elif [ "$before" = "$after" ]; then
    echo no
  else
    echo yes
  fi
}

# Signs in with the first account of the README's table, like a browser that keeps its cookie.
cookies="$(mktemp)"
sign_in() {
  local account
  account="$(sed -n 's/^| `\([^`]*\)` | `\([^`]*\)` | .*/{"userName":"\1","password":"\2"}/p' README.md | head -n 1)"
  curl --silent --output /dev/null --max-time 5 --cookie-jar "$cookies" --json "$account" "$app/api/auth/login"
}
# 200 for somebody who is signed in, 204 for nobody.
who_is_signed_in() { curl --silent --output /dev/null --write-out '%{http_code}' --max-time 5 --cookie "$cookies" "$app/api/auth/me"; }

app_started() { docker inspect --format '{{.State.StartedAt}} {{.RestartCount}}' "$(docker compose ps --quiet app)"; }
volume_created() { docker volume inspect --format '{{.CreatedAt}}' trikego_db-data; }

start_command="$(grep --max-count=1 '^docker compose up' README.md 2>> "$log")"
[ -n "$start_command" ] || give_up "M1-1 the README has no line with the start command"
docker compose down --volumes >> "$log" 2>&1

start_as_in_the_readme "M1-1 the README's command starts the app with an empty database"

page="$(curl --silent "$app/")"
script="$(sed -n 's/.*<script src="\([^"]*\)".*/\1/p' <<< "$page" | head -n 1)"
version="$(sed -n 's/.*<Version>\(.*\)<\/Version>.*/\1/p' Directory.Build.props)"
expect "M1-3 / is the page" 1 "$(grep --count '<app-root' <<< "$page")"
expect "M1-3 the script of the page is a script" "200 text/javascript" \
  "$(curl --silent --output /dev/null --write-out '%{http_code} %{content_type}' "$app/$script")"
expect "M1-3 a made-up address answers 200" 200 "$(status /made-up/address)"
expect "M1-3 a made-up address returns the page" "$page" "$(curl --silent "$app/made-up/address")"
for path in /api/unknown /hubs/unknown /missing.js; do
  expect "M1-3 $path" "404 not-found" "$(status "$path") $(code "$path")"
done
expect "M1-3 /api/about" "{\"name\":\"TrikeGo\",\"version\":\"$version\"}" "$(curl --silent "$app/api/about")"

user="$(MSYS_NO_PATHCONV=1 docker compose exec -T app stat -c %u /proc/1 2>> "$log")"
expect "M1-8 the app does not run as root" "a user other than 0" \
  "$([ "${user:-0}" != 0 ] && echo "a user other than 0" || echo "user '$user'")"
expect "M1-8 the port of the app" "127.0.0.1:$APP_PORT" "$(docker compose port app 8080)"
expect "M1-8 the port of the database" "127.0.0.1:15432" "$(docker compose port db 5432)"

started="$(app_started)"
docker compose stop db >> "$log" 2>&1
expect "M1-2 /health without database" 503 "$(status /health)"
docker compose start db >> "$log" 2>&1
wait_for_health 60
expect "M1-2 /health with the database again" 200 "$(status /health)"
docker compose pause db >> "$log" 2>&1
expect "M1-2 /health while the database hangs" 503 "$(status /health)"
docker compose unpause db >> "$log" 2>&1
wait_for_health 60
expect "M1-2 the app was not restarted" "$started" "$(app_started)"
expect "M2b-5 the trikes drive on after the database was away" yes "$(trikes_move)"

sign_in
expect "M3a-5 the README's first account can sign in" 200 "$(who_is_signed_in)"

created="$(volume_created)"
docker compose down >> "$log" 2>&1
start_as_in_the_readme "M1-4 a second start with the same data"
expect "M1-4 the volume is still the same" "$created" "$(volume_created)"
expect "ACCESS-6 after \"docker compose down\" nobody is signed in any more" 204 "$(who_is_signed_in)"
expect "M2b-6 the trikes drive on after a restart" yes "$(trikes_move)"
expect "M2b-6 the log since the restart names no error" 0 "$(docker compose logs app 2>> "$log" | grep --count ' ERR\]')"

echo
if [ "$failures" -gt 0 ]; then
  echo "$failures checks failed."
  exit 1
fi
echo "All checks passed. The stack is still running at $app"
