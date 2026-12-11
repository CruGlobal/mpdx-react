# MPDX-10467 plan: the senior Salary Calculation includes a new staff spouse

Spec: `docs/superpowers/specs/2026-12-11-MPDX-10467-senior-spouse-new-staff-design.md`. Answer keys:
`src/answer-key/MPDX-10467/` (builders never edit them or any test). Paths below are under
`src/components/HrTools/SalaryCalculator/` (SC).

Codegen: the stage API lacks the new fields. Run
`API_URL=/private/tmp/claude-503/s/830999237593/scratchpad/schema/mpdx_api_10467.json yarn gql` after any `.graphql`
change (an introspection dump of mpdx_api #3916's schema).

## Task 1: data

- `SalaryCalculatorContext/SalaryCalculation.graphql`, fragment `SalaryRequestFields`: add `spousePayOption
spousePartialSalary spousePreviouslyHired newStaffSpouse { payOptions payOption delayedPayroll
previouslyHiredRequired fullSalary salary }`. Regenerate.

## Task 2: context

- `SalaryCalculatorContext/SalaryCalculatorContext.tsx` (~137-151): read `newStaffSpouse` from the request. Keep the
  second `hcm` row as `hcmSpouse` when it is `salaryRequestEligible` (today) OR when `newStaffSpouse` is non-null and
  not `delayedPayroll`. While `delayedPayroll`, `hcmSpouse` is null. Expose `newStaffSpouse` on the context value.
  Re-derive when the fragment changes (it can appear after the first save).

## Task 3: requested salary card

- `SalaryCalculation/RequestedSalaryCard/RequestedSalaryCard.tsx`: when `newStaffSpouse`, render the spouse cell as
  read-only `formatCurrency(newStaffSpouse.salary)` plus a note (Trans/t) that the amount comes from the spouse's sent
  New Staff goal and to talk with their MPD Coach about it; drop the yup `spouseSalary` rule and the spouse's minimum
  text, Minimum Salary row and Current Requested Salary cells for them.

## Task 4: pay choice block (new component, e.g. `SalaryCalculation/NewStaffSpousePay/NewStaffSpousePay.tsx`)

- Rendered on the Salary Calculation step when `newStaffSpouse` is non-null.
- Radio group (labels "Full Pay", "Partial Pay", "Delayed Payroll") with `DescribedRadioOption`
  (`src/components/HrTools/Shared/`); only `payOptions`. Senior-side descriptions. Saves `spousePayOption` via
  `useSaveField` on change.
- "Has Cru hired your spouse before?" with `NsSalaryCalculator/Shared/YesNoQuestion.tsx` when
  `previouslyHiredRequired` (radiogroup accessible name = that question; Yes/No radios). Saves
  `spousePreviouslyHired`. Yes disables the Delayed radio and shows "Delayed Payroll is only for someone Cru has never
  hired."; if `payOption` is DELAYED, the Yes save also sends `spousePayOption: null` in the same mutation.
- Partial amount: an `AutosaveTextField` for `spousePartialSalary` (label contains "partial"), yup min 1200 (message
  mentions $1,200) and max `fullSalary` (message mentions the full amount), shown when the choice is PARTIAL.
- Forced Delayed (`payOptions` is only DELAYED): show "Delayed Payroll" as text (or a disabled checked radio); save
  nothing.
- Delayed notice (when `delayedPayroll`): spouse paid $0 until HR hires them; the senior's limit is the single limit
  (`formatCurrency(calculations.combinedCap)`); email HR@cru.org to come off it, then send a new Salary Calculation.
- AC12: radio groups use `useRadioValidity`; partial field validity comes from its schema, so Continue/Submit disable
  through the form's validity (`StepNavigation.tsx`).

## Task 5: other cards

- `YourInformation/MhaRequestSection` (`useMhaRequestData.ts`, notice at `MhaRequestSection.tsx:122-136`): no spouse MHA
  field or ineligible notice when `newStaffSpouse`.
- `403bSection/403bSection.tsx` and `Summary/SalaryCalculationCard.tsx` (~110-132): for a new staff spouse show
  `spouseCalculations.contributing403bFraction` as a read-only percent, not `hcmSpouse.fourOThreeB`.
- `SalaryCalculation/useSpouseCapFirst.ts`: return not blocked when `newStaffSpouse` is non-null.
- `Summary/*`: show the spouse's pay choice label (and partial amount on Partial Pay); `Summary/MhaCard.tsx` shows no
  spouse MHA rows for a new staff spouse; Delayed shows the household as single (no spouse column).

## Task 6: strings

- New user text through `t()` / `Trans`. Run `yarn extract` only if the repo's flow requires it for new strings
  (don't hand-edit `public/locales/`).

## Checks

- `yarn lint:ts`, `yarn lint:ci` on changed files, `yarn test src/answer-key/MPDX-10467` and the tests near the
  changed files.

## Checker review round

- Fixed: the "hired before" question had no error while unanswered (AC12). `YesNoQuestion` takes an optional error
  text; the pay group's helper text is now linked by `aria-describedby` (was a nit).
- Kept, AC6: chosen Delayed Payroll shows no "email HR@cru.org" text. AC6 says that text shows only when HR set
  Delayed; a senior who chose it can change the choice on the form.
- Kept, summary MHA card lines 15 and 19 (Minimum Required Salary) for the spouse: AC8 covers the Salary
  Calculation step's rows. Lines 15 and 19 are the worksheet math that lines 16 and 20 read, so blanking them would
  leave those lines unexplained. Line 17 (the spouse MHA) shows a dash, per AC10.
- Nits for the PR description: the summary Pay row uses `<TableCell scope="row">` like the rows around it. The checker's note that the API skips the $1,200 floor was wrong:
  `SalaryRequest` validates `spouse_partial_salary >= 1,200` on save.
