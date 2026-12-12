# MPDX-10489: The error impact count leaves out React's "hydrating" message

## Why

The "MPDX React error impact over budget" and "error impact spike" alerts in
Datadog have been flipping in and out of Alert many times a day since at least
11/12/2026. Almost all of it is one React message: "There was an error while
hydrating but React was able to recover by instead client rendering from the
nearest Suspense boundary" (React error #422). Since 10/21/2026 it has hit about
85% of daily active users. MPDX-10488 covers its cause and the real fix.

Both alerts already leave out hydration messages with `*ydration*`, but this
message says "hydrating", so it gets counted. An alert stuck in Alert can't warn
us about a real outage.

The tool that works out these alert lines keeps its own copy of what the alert
counts, so it has to change along with the alert in cru-terraform.

## What changes for people who use MPDX

Nothing. This only changes the tool developers run to set the alert lines.

## In scope

- The tool's "error impact" count leaves out messages that contain "ydrating",
  exactly as the live alerts will.

## Out of scope

- The alerts themselves (the matching cru-terraform PR).
- Fixing the hydration error (MPDX-10488).
- What the app reports to Datadog and Rollbar (`suppressedErrorPatterns`).
- The alert lines. Replaying the last 7 days with the new filter, the over
  budget alert peaks at 10.6 (its line is 50) and the spike alert crosses its
  line of 6 twice, which matches the August calibration.

## Acceptance criteria

1. The tool's "error impact" search leaves out errors whose message contains
   "ydrating", along with everything it leaves out today.
2. The noise clause is identical to `rum_error_noise` in cru-terraform
   `applications/mpdx/web-react/datadog.tf`.
3. The other three searches the tool runs are unchanged.

Risky: no

## Questions for the BA

None.

## Decided by the build pane (overrule any of these)

- Justin approved the exact change on 12/11, so that stands in for the spec's
  plain-words review.
- No plan file and no answer keys: the change is one word in one search string,
  and the unit test pins the whole string.
- `*ydrating*` rather than widening `*ydration*` to `*ydrat*`, so the existing
  pattern keeps meaning what it does today.

## Design notes

- `scripts/safety-nets/lib/signals.ts`, `NOISE_EXCLUSION_CLAUSE`: add
  `*ydrating*` after `*ydration*`.
- Expected clause:
  `-@error.message:(*ydration* OR *ydrating* OR *server-rendered* OR *Script\ error* OR *ResizeObserver*) -@error.type:AbortError`
- No file in `.github/CODEOWNERS` is touched, so Risky is no.
- README: add a known caveat that hydration errors don't count, so a hydration
  regression from another change won't trip these alerts.
- Test inputs: `signalByKey('errorImpact').searchQuery` equals the expected
  search; the `failedApi` test stays as it is.
