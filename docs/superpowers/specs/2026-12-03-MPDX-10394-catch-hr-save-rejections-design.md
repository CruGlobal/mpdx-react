# MPDX-10394: catch failed HR tools saves so they don't become unhandled rejections

Ticket: [MPDX-10394](https://jira.cru.org/browse/MPDX-10394)

## Why

When a save fails, the global Apollo error link (`src/lib/apollo/client.ts`)
already shows the user the error in a snackbar. Several HR tools start a save
and never catch its promise, so the same failure also becomes an unhandled
promise rejection, which Datadog RUM counts as user frustration. #2153 fixed
this in the Goal Calculator grid and household expenses header, and #2132 in
the shared `useAutosave` hook, with `.catch(() => {})` and a comment that the
error link already reports it. These places still have the bug.

## In scope

1. Goal Calculator Information forms:
   - `InformationCategoryPersonalForm`: the benefits plan reset
     (`saveField({ benefitsPlan: null })`) and the geographic location change.
   - `InformationCategoryFinancialForm`: the SECA select.
2. `Shared/CalculationReports/CustomAutosave/useCustomAutosave.ts`: both
   `saveValue` calls in `onBlur` (clearing to null, and saving a value). This is
   the hook behind `AutosaveCustomTextField` in Additional Salary Request and
   Minister Housing Allowance, and the twin of #2132.
3. New Staff questionnaire `DebtQuestions`: the "No" debt answer that zeroes
   the three debt payments.
4. Additional Salary Request `RequestPage`, Continue on the first page: when
   creating the request fails, the user stays on the first page and sees a
   snackbar that the request could not be started and to try again. The page
   type and the "new ASR" flag do not change, and the step does not advance.

For items 1 to 3, catch the rejection and do nothing else, with the same
comment #2153 used. The error link already tells the user. Catch at the listed
call sites, not inside shared save functions (`saveField`, the NSO context's
save), so other callers that await them still see a rejection.

## Out of scope

- Other HR tools saves that already catch, or that await inside a handler that
  catches.
- Changing what the error link shows.
- ASR Continue when no request needs creating (it already just moves on).

## Decided

- The ASR message is a snackbar with variant `error`, the way the ASR context
  shows its other results. Text: "We couldn't start your request. Please try
  again." The error link's own snackbar with the server message still shows
  too; ours tells the user what to do next.

## Acceptance criteria

1. Each save in items 1 to 3, when its mutation fails, leaves no unhandled
   promise rejection.
2. Those saves still send the same mutation with the same values as today.
3. `useCustomAutosave`: a failed save on blur (value or cleared to empty)
   leaves no unhandled rejection.
4. ASR first page, no request yet (or the latest is Approved and Paid): when
   `CreateAdditionalSalaryRequest` fails, clicking Continue leaves no unhandled
   rejection, the page stays on the first step, and the snackbar "We couldn't
   start your request. Please try again." shows.
5. ASR first page: when `CreateAdditionalSalaryRequest` succeeds, Continue moves
   to the next step as today, with no error snackbar.

Risky: no

## Questions for the BA

None.
