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

echo "Waiting up to ${WAIT_SECONDS}s for ${SITE} to serve ${SHA}"
deadline=$((SECONDS + WAIT_SECONDS))
until curl -fsS "${SITE}/login" | grep -q "${SHA}"; do
  if ((SECONDS >= deadline)); then
    fail "${SITE} never served ${SHA}. Check the Amplify build for the staging branch."
  fi
  sleep "${POLL_SECONDS}"
done
echo "Live: ${SITE} is serving ${SHA}"

login_html="$(curl -fsS "${SITE}/login")" || fail "GET /login failed"
grep -qi "sign in" <<<"${login_html}" || fail "/login rendered without a Sign In button"
echo "OK: /login renders"

manifest="$(grep -oE '/_next/static/[^"]+/_buildManifest\.js' <<<"${login_html}" | head -1)"
[[ -n "${manifest}" ]] || fail "/login has no build manifest script"
curl -fsS -o /dev/null "${SITE}${manifest}" || fail "Build assets did not load: ${manifest}"
echo "OK: build assets load"

curl -fsS "${SITE}/api/auth/providers" | grep -q '"okta"' ||
  fail "/api/auth/providers has no Okta provider, so nobody can sign in"
echo "OK: Okta sign-in is offered"

curl -fsS -X POST "${API}" -H 'content-type: application/json' \
  -d '{"query":"{__typename}"}' | grep -q '"Query"' ||
  fail "The GraphQL API at ${API} did not answer"
echo "OK: GraphQL API answers"

echo "Smoke test passed for ${SHA}"
