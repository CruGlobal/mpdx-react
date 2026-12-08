#!/usr/bin/env bash
# Post-deploy smoke test for stage: waits for the new build, then checks the sign-in path end to end.
# Usage: scripts/stage-smoke-test.sh <commit sha> [site url] [api url]
set -euo pipefail

SHA="${1:?commit sha required}"
SITE="${2:-https://stage.mpdx.org}"
API="${3:-https://api.stage.mpdx.org/graphql}"
WAIT_SECONDS="${WAIT_SECONDS:-2400}"
POLL_SECONDS="${POLL_SECONDS:-30}"

fail() {
  echo "::error::$1"
  exit 1
}

fetch() {
  curl -fsS --max-time 30 --retry 3 --retry-all-errors "$@"
}

echo "Waiting up to ${WAIT_SECONDS}s for ${SITE} to serve ${SHA}"
deadline=$((SECONDS + WAIT_SECONDS))
login_html=""
last_status=""
server_errors=0
while true; do
  if html="$(curl -fsS --max-time 30 "${SITE}/login")"; then
    login_html="${html}"
    server_errors=0
    [[ "${login_html}" == *"${SHA}"* ]] && break
  else
    last_status="$(curl -s -o /dev/null -w '%{http_code}' --max-time 30 "${SITE}/login" || true)"
    if [[ "${last_status}" == 5* ]]; then
      server_errors=$((server_errors + 1))
      # A deploy swap can blip once; ten in a row means /login itself is broken
      ((server_errors >= 10)) && fail "/login keeps returning ${last_status}, so the page is broken, not the Amplify build"
    else
      server_errors=0
    fi
  fi
  if ((SECONDS >= deadline)); then
    fail "${SITE} never served ${SHA} (last /login status: ${last_status}). Check the Amplify build for the staging branch, and that the page still embeds the build SHA in its Datadog RUM config."
  fi
  sleep "${POLL_SECONDS}"
done
echo "Live: ${SITE} is serving ${SHA}"

[[ "${login_html}" == *">Sign In<"* ]] || fail "/login rendered without a Sign In button"
echo "OK: /login renders"

manifest="$(grep -oE '/_next/static/[^"]+/_buildManifest\.js' <<<"${login_html}" | head -1 || true)"
[[ -n "${manifest}" ]] || fail "/login has no build manifest script"
fetch -o /dev/null "${SITE}${manifest}" || fail "Build assets did not load: ${manifest}"
echo "OK: build assets load"

providers="$(fetch "${SITE}/api/auth/providers")" || fail "GET /api/auth/providers failed"
[[ "${providers}" == *'"okta"'* ]] || fail "/api/auth/providers has no Okta provider, so nobody can sign in"
echo "OK: Okta sign-in is offered"

graphql="$(fetch -X POST "${API}" -H 'content-type: application/json' -d '{"query":"{__typename}"}')" ||
  fail "The GraphQL API request to ${API} failed"
[[ "${graphql}" == *'"Query"'* ]] || fail "The GraphQL API at ${API} did not answer"
echo "OK: GraphQL API answers"

echo "Smoke test passed for ${SHA}"
