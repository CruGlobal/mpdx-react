# Safety Nets CLI

Calibrates thresholds for the MPDX production RUM monitors, which live in
`cru-terraform applications/mpdx/web-react/datadog.tf`. Static thresholds rather
than anomaly detection, which isn't available on this Datadog account — so the
baseline has to be resampled by hand.

## Usage

```bash
yarn calibrate-safety-nets | pbcopy
```

Requires `DATADOG_API_KEY` and `DATADOG_APP_KEY` (with `rum_apps_read`
permission) in the environment or `.env.local`

It reads 28 days of RUM history and prints an HCL block on **stdout**. Copy the
HCL and replace the `rum_thresholds` block in `cru-terraform` and open a PR.

Rerun and re-paste whenever a signal's query, window, or threshold config
changes in `lib/signals.ts`, and whenever thresholds go stale (RUM traffic
patterns drift over months).

## Known caveats

- **Browser RUM only.** A backend-only incident with no client-visible symptom
  won't trip these monitors.
- **Zero-traffic windows never alert.** The monitors set
  `notify_no_data = false`, so an outage that stops RUM events entirely trips
  nothing here.
- **`errorImpact` leaves out React hydration errors** (MPDX-10489), including
  "There was an error while hydrating" (React #422). The cache restore gate
  makes React report that on most page loads until MPDX-10488 is fixed. A
  hydration mismatch caused by any other change won't trip these monitors.
- **`failedApi` leaves out `graphql_network` errors** (cru-terraform#14017,
  MPDX-10469). Most of them are the browser dropping its connection, which we
  can't fix and which kept the monitor firing on normal noise. That tag also
  covers 4xx responses and parse errors, so those don't count either. 5xx
  responses still count through `@resource.status_code:>=500`.
- **LCP has a strong daily cycle** (~2.7s troughs to ~6.1s peaks per 2h p75
  bucket, measured 2026-08-07). Thresholds come from one global percentile over
  28 days, so `perf` carries headroom above the recurring daily peaks — which
  also means a regression that stays under the morning peak is invisible. If the
  perf monitor trips at a consistent time of day, suspect miscalibration before
  regression.
- **Alerting is email, not paging.** Critical breaches notify
  `local.rum_alert_handle` in `datadog.tf`; warnings are visible in Datadog but
  notify no one.

Who gets alerted, the self-healing agent, the stage smoke test and how to roll back: see `docs/safety-nets.md`.
