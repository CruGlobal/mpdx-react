# MPDX-10467: the senior spouse's Salary Calculation includes a new staff spouse

## Why

A new staff member married to senior staff is paid as senior staff, so the New Staff Salary Calculation turns them
away. Payroll (Grace) chose to have the senior spouse's Salary Calculation include the new staff spouse, even before
HR shows them hired, so the household is held to the senior cap rules. Grace and Marc confirmed on 12/11/2026:

- The new staff spouse's first salary is the amount their MPD Coach's sent New Staff goal sets. Nobody types a
  different amount for them.
- They choose their own pay: Full Pay (that amount), Partial Pay (a lower amount, at least $1,200 a year), or Delayed
  Payroll ($0 until HR hires them).
- While they are on Delayed Payroll, the senior spouse's limit is the single limit, not the couple's.
- Once HR hires them as active staff, the normal couple Salary Calculation applies.

MPDX already works out who the new staff spouse is, which choices they have and their salary. This change is the form.

## What changes for people who use MPDX

A senior staff member whose spouse is joining staff and not hired yet opens their Salary Calculation and sees their
spouse on it. The senior fills in the spouse's choices for them, as they do for the rest of the household:

- The spouse's requested salary is shown, not typed, with a note that it comes from the spouse's MPD Coach's goal.
- The senior picks the spouse's pay: Full Pay, Partial Pay or Delayed Payroll, showing only the choices the spouse's
  HR status allows.
- Partial Pay asks for an amount from $1,200 a year up to the full amount.
- If Delayed Payroll is one of the choices, the form asks whether Cru has hired the spouse before. Delayed Payroll is
  only for someone Cru has never hired.
- When the spouse is on Delayed Payroll (chosen, or already set by HR), the form shows only the senior staff member's
  column, says the spouse is paid $0 until HR hires them, and says the senior's limit is the single limit while that
  lasts. When HR set it, the form also tells them how to come off Delayed Payroll: email HR@cru.org; once HR updates the
  status, send a new Salary Calculation.
- The spouse's column leaves out what doesn't apply to them yet: no MHA, no lowest-allowed salary, no current salary
  from payroll. Their 403(b) shows the rate the form uses for them, read-only.
- The form never tells the senior to raise the new staff spouse's salary first.

Everyone else sees the form exactly as today.

## In scope

- The senior Salary Calculation steps: the spouse column, the pay choice, the partial amount, the "hired before"
  question, the Delayed Payroll view and messages, and the summary showing the spouse's choice.
- Only when MPDX says the request has a new staff spouse.

## Out of scope

- The New Staff Salary Calculation's own steps and messages.
- The Salary Calculation landing page and its cards.
- Additional Salary Requests and MHA requests.
- Any change to how caps or approvals are worked out.
- Changing the senior's own salary, MHA or 403(b) fields.

## Acceptance criteria

1. A senior request whose spouse is a new staff spouse on Full Pay shows a spouse column whose requested salary is the
   spouse's set amount (for example $42,000.00) and can't be typed in. A note says the amount comes from the spouse's
   New Staff goal and to talk with their MPD Coach about it.
2. The spouse's pay choice shows only the choices MPDX allows for them: Full Pay, Partial Pay and Delayed Payroll for a
   spouse not hired yet; Full Pay and Partial Pay for a spouse HR has hired who is still raising support.
3. Choosing a pay option saves it right away for the spouse.
4. Choosing Partial Pay shows an amount field. An amount under $1,200 or over the full amount shows an error and isn't
   accepted. A valid amount saves, and the spouse column then shows that amount.
5. When Delayed Payroll is one of the choices, the form asks "Has Cru hired your spouse before?" and saves the answer.
   If the answer is yes, Delayed Payroll can't be chosen and the form says it's only for someone Cru has never hired.
   If Delayed Payroll was already chosen and the answer changes to yes, the pay choice is cleared in the same save so
   the senior picks again.
6. When the spouse is on Delayed Payroll (chosen, or set by HR so it's the only choice), the form shows no spouse salary
   column, says the spouse is paid $0 until HR hires them, and says the senior's limit is the single limit (shows that
   amount). When HR set it, the form also says to email HR@cru.org to come off Delayed Payroll, then send a new Salary
   Calculation once HR updates the status.
7. When HR has already set Delayed Payroll (the only choice), the choice shows as Delayed Payroll and can't be changed.
8. For a new staff spouse, the spouse MHA field and the spouse MHA "not eligible" note aren't shown, the spouse's
   lowest-allowed salary and current salary rows aren't shown, and the spouse's 403(b) shows read-only as the rate the
   calculation uses for them.
9. The "raise your spouse's salary first" message never appears for a new staff spouse.
10. The summary step shows the spouse's pay choice (and partial amount on Partial Pay) and no spouse MHA, and on Delayed
    Payroll shows the household as single.
11. A senior request with no new staff spouse looks and behaves exactly as today (spouse column, typed salary, MHA,
    cap-first message), and a single senior sees no spouse column.
12. The senior can't continue past the step until the spouse's pay choice is picked and, when asked, the "hired before"
    answer and the partial amount are filled in (Continue stays disabled; each field shows its own error).

Risky: no

## Questions for the BA

None.

## Design notes

For the agents. Paths are under `src/components/HrTools/SalaryCalculator/` (SC) unless noted.

API contract (mpdx_api PR #3916, branch `MPDX-10467-senior-spouse-new-staff`):

- `SalaryRequest.newStaffSpouse: SalaryRequestNewStaffSpouse` (null unless applicable): `payOptions:
[SalaryRequestPayOption!]!` (FULL, PARTIAL, DELAYED), `payOption: SalaryRequestPayOption` (stored choice, or DELAYED
  when forced; null when unset or not allowed), `delayedPayroll: Boolean!`, `previouslyHiredRequired: Boolean!`,
  `fullSalary: Float!` (line 11), `salary: Float!` (amount for the choice; 0 for Delayed or for Partial with no amount).
- Inputs on `updateSalaryRequest` attributes: `spousePayOption`, `spousePartialSalary` (PARTIAL only, 1200 to
  `fullSalary`), `spousePreviouslyHired` (only when `previouslyHiredRequired`). Don't send `spouseSalary` for a new
  staff spouse (the API resets it). A forced Delayed needs no save from the form: the API stores it at submit.
- The API refuses DELAYED with `spousePreviouslyHired: true` (model validation, raised by the update mutation), so AC5's
  clear must send `spousePayOption: null` with `spousePreviouslyHired: true` in one save. The NS calculator does the same
  (`NsSalaryCalculator/.../NsYourInformationStep.tsx:76-79`).
- `spouseCalculations` is the spouse's column (null while Delayed); its `contributing403bFraction` is the goal's rate
  (the API swaps it in). While Delayed, `calculations.combinedCap` is the single cap.
- Submit errors (plain text from the API): "Spouse pay option is required", "Spouse pay option must be Full Pay or
  Partial Pay", "Spouse previously hired must be answered", "Spouse partial salary is required for partial pay",
  "Spouse partial salary cannot be more than the full requested salary", "Spouse salary cannot be $0 unless you choose
  Delayed Payroll".
- Edge: a request created while the flag was off gets `new_staff_spouse_allowed` on its first edit with the flag on, so
  `newStaffSpouse` can appear after the first save. The context must react to the fragment changing.

Where things change:

- `SalaryCalculatorContext/SalaryCalculation.graphql`: add `newStaffSpouse { payOptions payOption delayedPayroll
previouslyHiredRequired fullSalary salary }` and `spousePayOption spousePartialSalary spousePreviouslyHired` to the
  `SalaryRequestFields` fragment (the update mutation returns it).
- `SalaryCalculatorContext.tsx:137-151`: today `hcmSpouse` is kept only when `salaryRequestEligible`, and most spouse
  cells key off `hcmSpouse` (`StepCard.tsx:43`, RequestedSalaryCard, GoalSalaryRow, MaxAllowableSection, 403bSection,
  SalarySummaryCard, StaffInfoSummaryCard). Add: a non-delayed new staff spouse keeps the second `hcm` row as
  `hcmSpouse`; while `delayedPayroll`, `hcmSpouse` is null (so every spouse column drops) and a Delayed notice shows.
  Expose `newStaffSpouse` from the context.
- `SalaryCalculation/RequestedSalaryCard/RequestedSalaryCard.tsx`: for a new staff spouse, show `newStaffSpouse.salary`
  read-only with the AC1 note instead of the `spouseSalary` AutosaveTextField (286-294); drop the yup `spouseSalary`
  rule (164-189); leave the spouse out of the intro's minimum text (205-213), the Minimum Salary row (255-262) and the
  Current Requested Salary row (235-238).
- New pay block (spouse only) on the Salary Calculation step: radio of `payOptions` built with `DescribedRadioOption`
  (`src/components/HrTools/Shared/`); write senior-side option text (the NS calculator's `usePayOptionText` is private
  and speaks to the new staff member about line 15). Partial amount field with the same rules as
  `NsSalaryCalculator/Pay/PartialSalaryField.tsx`'s private `usePartialSchema` (min `PARTIAL_MINIMUM` 1200 from
  `payRules.ts`, max `fullSalary`). "Hired before" via `NsSalaryCalculator/Shared/YesNoQuestion.tsx`, with
  `useRadioValidity` for AC12. Save with `useSaveField` / `AutosaveTextField` (`fieldName` is
  `keyof SalaryRequestUpdateInput`).
- `YourInformation/MhaRequestSection` (`useMhaRequestData.ts:22-27`, notice at `MhaRequestSection.tsx:122-136`): no
  spouse MHA field or ineligible notice for a new staff spouse.
- `403bSection/403bSection.tsx` and `Summary/SalaryCalculationCard.tsx:110-132`: for a new staff spouse show
  `spouseCalculations.contributing403bFraction` (the goal's rate), read-only, not `hcmSpouse.fourOThreeB`.
- `SalaryCalculation/useSpouseCapFirst.ts`: not blocked when `newStaffSpouse` is non-null.
- Summary: `Summary/MhaCard.tsx` shows no spouse MHA rows for a new staff spouse; add the spouse's pay choice (and
  partial amount) where the summary lists the spouse's salary; Delayed shows single.
- AC12: Continue/Submit disable from the form's validity (`StepNavigation.tsx:188-205`).

Tests: `SalaryCalculatorTestWrapper.tsx` (GqlMockedProvider; mocks `Hcm`, `SalaryCalculation`, ...; props
`salaryRequestMock`, `hcmSpouse`, `hasSpouse`). Save assertions: `toHaveGraphqlOperation('UpdateSalaryCalculation',
{...})`. Test inputs:

- not hired yet: `newStaffSpouse { fullSalary: 42000, salary: 42000, payOptions: [FULL, PARTIAL, DELAYED], payOption:
FULL, previouslyHiredRequired: true, delayedPayroll: false }`, `spouseCalculations` with `contributing403bFraction:
0.0625` (6.25%), the HCM spouse row with a different 403(b) rate (7%) and a board-approved MHA (to prove AC8 hides it);
- hired, raising support: `payOptions: [FULL, PARTIAL]`, `previouslyHiredRequired: false`;
- forced Delayed: `payOptions: [DELAYED]`, `payOption: DELAYED`, `delayedPayroll: true`, `salary: 0`,
  `spouseCalculations: null`, `calculations.combinedCap: 85000`;
- AC5 clear: `payOption: DELAYED`, `spousePreviouslyHired: false`, answer changes to yes, expect one save with
  `spousePreviouslyHired: true, spousePayOption: null`;
- partial amounts 1199.99 (error), 1200 (ok), 42000 (ok), 42000.01 (error);
- AC11: an ordinary married request (`newStaffSpouse: null`) and a single one.

Codegen: `yarn gql` reads the schema from `API_URL` (default stage). Stage doesn't have #3916 yet, so point `API_URL`
at a local mpdx_api on the #3916 branch, or CI stays red on codegen until the API is on stage (same as #2352).

Open with Grace (not blocking, API side): whether the single limit while Delayed should be the SOSA limit. The form
shows whatever limit the API sends.
