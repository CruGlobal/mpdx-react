# MPDX-10469: The failed API calls threshold tool stops counting dropped connections

## Why

The "MPDX React failed API calls" alert in Datadog fired on normal noise. Most of
that noise was people's browsers losing their connection, which we can't fix.
cru-terraform#14017 changed the alert so it no longer counts dropped connections,
and raised its critical line from 6 to 8 sessions (warning stays at 4).

MPDX has its own tool that works out these alert lines from the last 28 days of
data. It keeps its own copy of what the alert counts. If that copy still counts
dropped connections, the next time someone runs the tool it would suggest lines
for the old alert, not the one that is live now.

## What changes for people who use MPDX

Nothing. This only changes the tool developers run to set the alert lines.

## In scope

- The tool's "failed API calls" count matches the live alert: server errors and
  GraphQL errors, but not dropped connections.

## Out of scope

- The alert itself and its numbers (done in cru-terraform#14017).
- The other three alerts the tool covers.
- How the app reports errors to Datadog.

## Acceptance criteria

1. The tool's "failed API calls" search counts GraphQL errors and server errors
   (500 and up) for real users in production, exactly as the live alert does.
2. The tool's "failed API calls" search does not count dropped connections.
3. The other three searches the tool runs are unchanged.

Risky: no

## Questions for the BA

None.

## Decided by the build pane (overrule any of these)

- The handoff Jeff OK'd on 12/10 names the exact change, so it stands in for the
  spec's plain-words review.
- No plan file: the change is one search string and a comment.

## Design notes

- `scripts/safety-nets/lib/signals.ts`, `failedApi.searchQuery`: change
  `@context.mpdxErrorType:(graphql OR graphql_network)` to
  `@context.mpdxErrorType:graphql`. The rest of the string stays the same, so it
  matches the `failed_api` entry of `rum_search` in cru-terraform
  `applications/mpdx/web-react/datadog.tf` after #14017 (that copy uses
  `local.rum_scope`, which equals `BASE_SCOPE` here).
- Expected string:
  `env:production service:mpdx-react @session.type:user ((@type:error @context.mpdxErrorType:graphql) OR (@type:resource @resource.status_code:>=500))`
- No file in `.github/CODEOWNERS` is touched, so Risky is no.
- The README and `docs/safety-nets.md` don't state the old search or the old
  numbers. The `cli.test.ts` fixture numbers come from mocked data, not the live
  thresholds, so they stay.
- Test inputs: `signalByKey('failedApi').searchQuery` equals the expected string;
  the other three `searchQuery` values equal today's.
