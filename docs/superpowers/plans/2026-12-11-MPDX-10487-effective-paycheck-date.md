# MPDX-10487 Show the request's own paycheck date: plan

Spec: `docs/superpowers/specs/2026-12-11-MPDX-10487-effective-paycheck-date-design.md`
Answer keys: `src/answer-key/MPDX-10487/` (commit 673b0f031)

**Goal:** the summary card's "Effective for Paycheck Dated" line and the section note show the paycheck date of
the request's own pay period, even after approval drops that period from the pick list. The pick list is unchanged.

**Approach:** the API (mpdx_api#3921) returns `effectivePaycheckDate` on the salary request. Select it in the
shared fragment, and let `useEffectivePaycheckDate` fall back to it when the pick list has no option for the
calculation's own date.

## Task 1: select the field

File: `src/components/HrTools/SalaryCalculator/SalaryCalculatorContext/SalaryCalculation.graphql`

- Add `effectivePaycheckDate` under `effectiveDate` in `fragment SalaryRequestFields`.
- Regenerate types against an API that has the field: `API_URL=http://localhost:3021/graphql yarn gql` with the
  mpdx_api worktree for #3921 running on port 3021. Generated files are gitignored.

## Task 2: fall back in the hook

File: `src/components/HrTools/SalaryCalculator/Shared/useEffectivePaycheckDate.ts`

- Keep today's lookup first: the option in `useEffectiveDateOptions()` whose `value` equals the date.
- When that finds nothing and the date equals `calculation?.effectiveDate`, return
  `calculation.effectivePaycheckDate` formatted with `dateFormatShort(DateTime.fromISO(...), locale)` (the same
  format as `shortLabel`; `useLocale` for the locale). Otherwise null.
- A one-line comment: approval drops the request's own period from the pick list.

## Not in this plan (checker's job)

- Default `effectivePaycheckDate: null` in `SalaryCalculatorTestWrapper`'s salary request mock.
- Unit tests for the hook fallback.
