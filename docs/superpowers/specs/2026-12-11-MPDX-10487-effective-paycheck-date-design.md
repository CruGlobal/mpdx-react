# MPDX-10487: Show the paycheck date after a Salary Calculation is submitted

Ticket: https://jira.cru.org/browse/MPDX-10487

## Why

After a senior staff member submits a Salary Calculation that is within their cap, the page that says "Thank you
for Submitting your Salary Calculation Form!" shows "Effective for Paycheck Dated" blank. Opening an approved
request again later shows it blank too. The request saved the right date, and SAA and HCM got it. Only the label is
blank.

The page finds the paycheck date in the list of pay periods people can pick. That list leaves out every period
that starts on or before the newest approved request's date, on purpose, so nobody picks a period that already has
an approved change. A request within the cap is approved the moment it is submitted, so its own period drops out
of that list and the page finds nothing.

## What changes for people who use MPDX

- After submitting a Salary Calculation, the "Effective for Paycheck Dated" line shows the paycheck date of the
  pay period the person picked, even when the request was approved right away.
- Opening an approved Salary Calculation later shows that paycheck date too, on the summary card and in the
  "Values shown reflect the paycheck dated ..." note under the form's sections. Today that note is missing for an
  approved request, for the same reason.
- Nothing else changes. The list of pay periods to pick from still leaves out periods that already have an
  approved change.

## In scope

- The "Effective for Paycheck Dated" line on the Staff Info Summary card, which shows on the Summary step and on
  the after-submit page, for a new request and for a reopened one.
- The "Values shown reflect the paycheck dated ..." note on the form's sections, which finds the date the same way.

## Out of scope

- Which pay periods people can pick. That list does not change.
- The saved request, SAA and HCM. They already have the right date.
- How the date is written (same short date format as today).

## Acceptance criteria

1. After a request within the cap is submitted and approved right away, the after-submit page shows "Effective for
   Paycheck Dated" with the paycheck date of the request's own pay period, even though that period is no longer in
   the list people can pick from. Example: pay period starting 12/1/2026, paycheck dated 12/15/2026, pick list now
   offers only periods from 12/16/2026 on: the line shows 12/15/2026.
2. Opening an approved request again later, view only, shows the same paycheck date on the summary card when its
   period is no longer in the pick list. Same example as criterion 1: shows 12/15/2026.
3. On that reopened approved request, the note on the form's sections reads "Values shown reflect the paycheck
   dated 12/15/2026." (today it doesn't show).
4. When the request's own pay period is still in the pick list (a request not yet approved), the line shows the
   date from the pick list, as today. Example: pick list holds the 12/1/2026 period with paycheck 12/15/2026, the
   request's own paycheck date says 12/20/2026: the line shows 12/15/2026.
5. When there is no paycheck date for the request anywhere, the line stays blank and the note doesn't show, as
   today. Example: pick list empty, no paycheck date on the request.
6. The pay period picker still offers only the periods in the pick list; it does not add the request's own
   approved period back. Example: request effective 12/1/2026, approved, paycheck 12/15/2026, pick list holds only
   the 12/16/2026 period (paycheck 12/31/2026): the picker offers one choice, 12/31/2026.

Risky: no

## Questions for the BA

(none)

## Design notes

- API (mpdx_api#3921, merges first): `SalaryRequest.effectivePaycheckDate: ISO8601Date` is the HCM regular process
  date of the period that starts on the request's `effectiveDate`, read from the unfiltered HCM periods. Null when
  the request has no effective date. `payrollDates` and its approved-period filter are unchanged.
- React: add `effectivePaycheckDate` to the `SalaryRequestFields` fragment
  (`SalaryCalculatorContext/SalaryCalculation.graphql`). `UpdateSalaryCalculation` (`Autosave/SalaryCalculation.graphql`,
  run by `useSaveField` when the date is picked) returns that fragment, so the field refreshes when the date changes.
  `SubmitSalaryCalculation` selects only `id status submittedAt`; the field is already in the cache by then.
- `Shared/useEffectivePaycheckDate.ts`: today it returns the `shortLabel` of the option in
  `useEffectiveDateOptions()` whose `value` equals the date (argument or `calculation.effectiveDate`). Keep that
  first. When that finds nothing and the date is the calculation's own `effectiveDate`, fall back to
  `calculation.effectivePaycheckDate` formatted with `dateFormatShort` (same format as `shortLabel`). Otherwise null.
  Callers: `StaffInfoSummaryCard` (no argument), `EffectiveDateNote` (no argument), `MhaEndWarning` (passes a date
  from an MHA_WOULD_END error; falls back only if that date is the calculation's own).
- The pick list (`useEffectiveDateOptions`, `EffectiveDateStep`) is not touched.
- Test inputs (all through `SalaryCalculatorTestWrapper`):
  - Criteria 1-3: `effectiveDate: '2026-12-01'`, `effectivePaycheckDate: '2026-12-15'`, status `Approved`,
    `payrollDates: [{ startDate: '2026-12-16', regularProcessDate: '2026-12-31' }]`. 1: `ReceiptStep`, row
    "Effective for Paycheck Dated" shows `12/15/2026`. 2: `SummaryStep` with `editing: false`. 3: `EffectiveDateNote`
    with `editing: false`, role `note` reads "Values shown reflect the paycheck dated 12/15/2026."
  - Criterion 4: status `InProgress`, `effectivePaycheckDate: '2026-12-20'`,
    `payrollDates: [{ startDate: '2026-12-01', regularProcessDate: '2026-12-15' }]`; shows `12/15/2026`.
  - Criterion 5: `effectivePaycheckDate: null`, `payrollDates: []`; row cell blank, no `note`.
  - Criterion 6: criterion 1's inputs, `EffectiveDateStep`; open the "Effective date" combobox: one option, 12/31/2026.
- Codegen reads the schema from the staging API, which won't have the field until mpdx_api#3921 is on stage. Locally,
  run `API_URL=<mpdx_api worktree>/app/graphql/schema.graphql yarn gql`. The PR's CI typecheck needs the API on
  staging (`Staging API` label, Jeff's call).
- Test mocks: `GqlMockedProvider` mocks an `ISO8601Date` it isn't given as a random date, so the shared test wrapper
  must default `effectivePaycheckDate` to null, or existing tests that expect a blank line see a random date. That is
  test code: the checker makes it, not a builder.
- Decided (in-scope): the fallback applies to every caller of the hook, so the section note also shows the date on a
  reopened approved request. Same bug, same fix; the ticket asks for the request's own saved period's date.
