# MPDX-10458 New Staff Salary Request Implementation Plan

**Goal:** New staff send their first salary request (Full, Partial or Delayed
pay) from a new HR Tools form whose numbers come from their sent New Staff goal.

**Architecture:** A separate tree, `src/components/HrTools/NsSalaryCalculator/`,
with its own provider, GraphQL documents, steps and landing, built on the
shared step framework (`PanelLayout`, `StepsList`, `useStepList`,
`AutosaveForm`, `useAutoSave`). The senior `SalaryCalculator` tree is not
changed. Two new pages under `hrTools/nsSalaryCalculator/`.

**Tech stack:** Next.js pages router, React, MUI v7, Apollo, yup, Luxon,
react-i18next.

**Spec:** `docs/superpowers/specs/2026-12-09-MPDX-10458-new-staff-salary-request-design.md`
(read it first, all of it). Answer keys: `src/answer-key/MPDX-10458/`.

## Rules for every builder

- Do not write or edit any test, and nothing in `src/answer-key/`. Do not
  special-case inputs to make tests pass. The checker writes unit tests.
- Follow `CLAUDE.md` and `src/components/HrTools/CLAUDE.md`: named exports,
  every user-visible string through `t()`, no default exports except pages,
  GraphQL documents next to their component, `id` on every object.
- Never touch `*.generated.ts` by hand, `public/locales/`, `next.config.ts`,
  or any file under `src/components/HrTools/SalaryCalculator/` (read them as
  patterns only). Never ask for `calculations`, `spouseCalculations`,
  `splitCapRequired`, `progressiveApprovalTier` or
  `progressiveApprovalTierReason` in a new staff document.
- Codegen: the stage API lacks the new fields. Always run
  `API_URL=/private/tmp/claude-503/-Users-jeff-clay-github-mpdx-react/959f54e3-6723-4315-a846-ccb18ae63925/scratchpad/api-10458-schema.json yarn gql`
  (an introspection JSON of mpdx_api#3895's schema), never plain `yarn gql`.
- Keep each function small (CodeScene: no function over ~70 lines, no
  condition with 2+ `&&`/`||`, no nesting 3 deep; pull logic into hooks or
  helpers). Commit each task with a subject of 10 words or less, starting
  `MPDX-10458`, ending with the line
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Before committing: `yarn eslint <changed files>` and `yarn lint:ts` clean.

## Exact strings (from the spec; use them as written)

- Menu and page title: `New Staff Salary Calculation Form`
- Steps: `1. Your Information`, `2. Salary Calculation`,
  `3. Pay While Raising Support`, `4. Summary`, `5. Receipt` (sidebar);
  step headings without the numbers.
- Landing intro: `Fill out this form to choose how you are paid while you raise support. Your salary comes from your New Staff goal.`
- Buttons: `Start Salary Request`, `Continue Salary Request`; Delete with
  accessible name `Delete request`; `View Request`, `Edit Request`, Print.
- No staff account: `Your staff account is not set up yet, so this request cannot be sent. Please email HR@cru.org.`
- Goal not sent: `Your New Staff goal has not been sent to you yet.`
- Question (single): `Has Cru ever hired you before, for example as an intern or part-time field staff?`
- Question (spouse joining): `Has Cru ever hired you or your spouse before, for example as an intern or part-time field staff?`
- Coach note: `These numbers come from your New Staff goal. If one is wrong, ask your MPD coach to change your goal.`
- Pay choices: `Full Pay`, `Partial Pay`, `Delayed Payroll`.
- Delayed limit (previously hired): `Only staff who have never been hired by Cru can choose Delayed Payroll.`
- Delayed text: `Only staff who have never been hired by Cru can choose Delayed Payroll. It means you are not fully hired yet, so you won't receive a paycheck or Cru benefits, and you must show proof of health coverage from another source.`
- Delayed gross: `No pay until you are fully hired`; Summary date: `None, Delayed Payroll`.
- Partial min: `Partial salary must be at least $1,200`.
- Partial max: `Partial salary cannot be more than your line 11 salary ({{amount}})`
  for the user, `Partial salary cannot be more than {{name}}'s line 11 salary ({{amount}})`
  for the spouse. Amount is currency, with cents only when the value has cents.
- Submit dialog: `Are you ready to send your New Staff Salary Request?`
- Receipt: `Your New Staff Salary Request has been sent.`

## Task 1: Gate and step list (shared hooks)

**Files:** modify `src/hooks/useIneligibleByGroup.ts`,
`src/components/Shared/UserTypeAccess/UserTypeAccess.tsx`,
`src/hooks/useHrToolsNavItems.ts`,
`src/components/HrTools/Shared/CalculationReports/Shared/sharedTypes.tsx`,
`src/hooks/useStepList.ts`; create `src/hooks/useNsSalaryCalculatorAccess.ts`.

1. `useIneligibleByGroup`: return `inNsSalaryCalcIneligibleGroup`, equal to
   `inNsGoalCalcIneligibleGroup` (base group not NewStaff).
2. `RequiredUserGroupEnum.NsSalaryCalc = 'nsSalaryCalc'` and its entry in
   `ineligibleByGroup` in `UserTypeAccess`.
3. `useNsSalaryCalculatorAccess()` returns `{ canUseNsSalaryCalculator,
loading }`: `process.env.DISABLE_NEW_REPORTS !== 'true' &&
!inNsSalaryCalcIneligibleGroup`. It must NOT call `useReportsDisabled`
   (that hides tools until the user confirms their staff group; spec AC1).
   Doc comment says why.
4. Nav item after `nsGoalCalculator`: `{ id: 'nsSalaryCalculator', title:
t('New Staff Salary Calculation Form'), hideItem: !canUseNsSalaryCalculator }`.
5. `FormEnum.NsSalaryCalc = 'NsSalaryCalc'` and its five step titles in
   `useStepList` (same shape as `SalaryCalc`).

## Task 2: GraphQL documents and codegen

**Files:** create under `src/components/HrTools/NsSalaryCalculator/`:
`NsSalaryCalculation.graphql`, `Landing/NsSalaryLanding.graphql`.

`NsSalaryCalculation.graphql`:

- `fragment NsCalculationFields on NewStaffSalaryCalculations` with every
  field of the type (lines 1-20, `secaFraction`, `requestedGross`, temp lines).
- `fragment NsSalaryRequestFields on SalaryRequest`: `id requestType status
effectiveDate location previouslyHired payOption partialSalary
spousePartialSalary phoneNumber emailAddress submittedAt updatedAt
newStaffCalculations { ...NsCalculationFields } spouseNewStaffCalculations
{ ...NsCalculationFields }`.
- `query NsSalaryCalculation($id: ID!) { salaryRequest(id: $id) { id ...NsSalaryRequestFields } }`
- `mutation UpdateNsSalaryCalculation($attributes: SalaryRequestUpdateInput!) { updateSalaryRequest(input: { attributes: $attributes }) { salaryRequest { id ...NsSalaryRequestFields } } }`
- `mutation SubmitNsSalaryCalculation($id: ID!) { submitSalaryRequest(input: { id: $id }) { salaryRequest { id status submittedAt } } }`

`Landing/NsSalaryLanding.graphql`:

- `query NsSalaryLanding($accountListId: ID!) { newStaffGoalCalculation(accountListId: $accountListId) { id } latestSalaryRequest(status: [IN_PROGRESS, PENDING, APPROVED, ACTION_REQUIRED]) { id ...NsSalaryRequestFields } }`
  (import the fragment the way other `.graphql` files do).
- `mutation CreateNsSalaryCalculation { createSalaryRequest(input: { requestType: NEW_STAFF }) { salaryRequest { id ...NsSalaryRequestFields } } }`
- Delete: reuse `src/components/HrTools/SalaryCalculator/Shared/DeleteSalaryCalculation.graphql`'s
  generated hook if its document fits (read only); otherwise add
  `mutation DeleteNsSalaryCalculation($id: ID!) { deleteSalaryRequest(input: { id: $id }) { id } }`.

Run codegen (command above) and `yarn lint:ts`.

## Task 3: Provider, autosave field, pay rules, pages and shell

**Files (create):** `NsSalaryCalculator/NsSalaryCalculatorContext.tsx`,
`NsSalaryCalculator/Autosave/useNsSaveField.ts`,
`NsSalaryCalculator/Autosave/NsAutosaveTextField.tsx`,
`NsSalaryCalculator/payRules.ts`, `NsSalaryCalculator/NsSalaryCalculator.tsx`,
`NsSalaryCalculator/NsCurrentStep.tsx`,
`pages/accountLists/[accountListId]/hrTools/nsSalaryCalculator/[calculationId]/index.page.tsx`.

1. Provider (pattern: senior `SalaryCalculatorContext.tsx`, read only):
   loads `NsSalaryCalculation` by `calculationId` from the router, and the
   `hcm` query (`src/components/HrTools/Shared/HcmData/Hcm.graphql`) once
   the request is loaded; `useHcmUnavailable`. Context value: `request`,
   `user` (= `hcm[0]`), `spouse` (= `hcm[1]` only when
   `spouseNewStaffCalculations` is non-null; no `salaryRequestEligible`
   filter), `hasSpouse`, steps from `useStepList(FormEnum.NsSalaryCalc)`,
   `currentIndex`, `handleNextStep`, `handlePreviousStep`, `percentComplete`,
   drawer state, `editing` (status IN_PROGRESS or ACTION_REQUIRED and
   `mode !== 'view'`), `saveAttributes(attrs)` (runs
   `UpdateNsSalaryCalculation` with `{ id, ...attrs }` and an optimistic
   response that merges only the changed fields into the current request),
   `trackMutation`/`isMutating` (`useTrackMutation`), load errors. A
   request whose `requestType` is `SENIOR` counts as a load error.
2. `useNsSaveField` + `NsAutosaveTextField`: copy the PDS pattern
   (`PdsGoalCalculator/Shared/Autosave/`) on the shared `useAutoSave`:
   `fieldName: keyof SalaryRequestUpdateInput`, value from the request,
   save through `saveAttributes`, skip unchanged values.
3. `payRules.ts` (pure, one place for D2/D5 and the ticket rules):
   `PARTIAL_MINIMUM = 1200`; `allowedPayOptions(previouslyHired)`;
   `partialMaximum(calculations)` = `calculations.salary` (to the cent);
   `needsEffectiveDate(payOption)` (false for DELAYED);
   `isInfoComplete(request)`, `isPayComplete(request)` (payOption set and
   allowed; Partial: each joining person's `tempSalary` between min and max;
   date set unless DELAYED); `formatMax(amount, locale)` (currency, cents only
   when present; use `src/lib/intlFormat`'s currency helper).
4. Shell `NsSalaryCalculator.tsx`: copy the senior `SalaryCalculator.tsx`
   layout (`PanelLayout`, `StepsList`, `useIconPanelItems`,
   `HcmUnavailableAlert`, `LoadErrorAlert`), one `AutosaveForm` around the
   current step and the step navigation; when not `editing`, show the Summary
   step read-only. `backHref` = `/accountLists/${accountListId}/hrTools/nsSalaryCalculator`.
   `NsCurrentStep` picks the step component by `currentIndex`.
5. Request page: copy the senior `[calculationId]/index.page.tsx`
   (`blockImpersonatingNonDevelopers`, `SidePanelsLayout`, `MultiPageMenu
selectedId="nsSalaryCalculator"`, `MultiPageHeader` with the title,
   `HcmSyncStatusProvider` like senior), gate `UserTypeAccess
requireUserGroups={RequiredUserGroupEnum.NsSalaryCalc}` with no
   `requireStaffAccount`. Default export the page component.
6. Step navigation `NsSalaryCalculator/NsStepNavigation.tsx`: Back,
   Continue (enabled when the current step's `payRules` check passes, AND
   `allValid` from `useAutosaveForm` on steps with text inputs: 3 and 4),
   Discard (deletes a draft and returns to the landing), and on the Summary
   step Submit, which opens the shared `SubmitModal`
   (`Shared/CalculationReports/SubmitModal`) with the dialog text, runs
   `SubmitNsSalaryCalculation`, and on success goes to the Receipt step. On
   error it stays on Summary (the global link shows the message). No MHA, no
   goal or location writes.

## Task 4: Steps 1-3

**Files (create):** `NsSalaryCalculator/YourInformation/NsYourInformationStep.tsx`,
`NsSalaryCalculator/SalaryLines/NsSalaryLinesStep.tsx`,
`NsSalaryCalculator/SalaryLines/NsLinesTable.tsx`,
`NsSalaryCalculator/Pay/NsPayStep.tsx`, `NsSalaryCalculator/Pay/PartialSalaryFields.tsx`,
`NsSalaryCalculator/Pay/PayStartDateField.tsx`,
`NsSalaryCalculator/Shared/YesNoQuestion.tsx` (if useful).

1. Step 1: names (`preferredName lastName` from `user` and `spouse`), the
   request's `location`, the question as a radio group (`RadioGroup` with
   `aria-labelledby` the question, options `Yes`/`No`) saved on change via
   `saveAttributes({ previouslyHired })`. Answering Yes while `payOption` is
   DELAYED saves `{ previouslyHired: true, payOption: null }` in one call.
2. Step 2: `NsLinesTable` renders rows for lines 1-15 and Salary Cap with one
   amount column per joining person (header: first names). Row labels follow
   `mpdx_api` `app/services/new_staff_goals/salary_calc_pdf_generator.rb`
   lines 80-114 (read it): line 2 shows the multiplier (`1 +
multiplierIncrement`, e.g. `1.4`) then an unnumbered `Base x Individual
Multiplier` row in dollars; line 4 then an unnumbered row with the
   location and `geographicMultiplier`, in dollars; lines 7 and 12 put the
   SECA rate in the label (`SECA, other taxes, Line 6 x 22%`); line 9 =
   `capPercentage403b`; line 14 = `percentage403b`. Leave out Contribution
   Type, the approval row and the MHA row. Whole dollars (no cents) for money,
   whole percent for rates. Each row's first cell starts with the line
   number. Layout: `StepCard`-style table, `tableLayout: fixed`, label column
   50%, amounts right-aligned with `whiteSpace: nowrap`, labels wrap. The
   coach note above the table (an `Alert severity="info"`).
3. Step 3: radio group of the allowed pay options (`payRules`), each with a
   one-line description; the Delayed limit text when previously hired; the
   Delayed text when DELAYED is picked; Full shows the yearly gross
   (`requestedGross`) per person; Partial shows one `NsAutosaveTextField`
   per joining person (`partialSalary`, `spousePartialSalary`, label
   `<First name>'s partial salary (line 16)`, `CurrencyAdornment` from
   `HrTools/Shared/Adornments.tsx`, yup `amount()` from `src/lib/yupHelpers`
   with min/max and the exact messages), side by side from `sm` up and
   stacked on phones, then rows 16-20 (`NsLinesTable` again; `—` for nulls;
   line 19 = `percentage403b`; line 20 = `tempGross`); `PayStartDateField`
   when `needsEffectiveDate`: an `NsAutosaveTextField select` on
   `effectiveDate` with `useEffectiveDateOptions()` (from
   `SalaryCalculator/EffectiveDateStep/useEffectiveDateOptions.ts`, import
   only), label `Pay start date`. Delayed shows `No pay until you are fully hired`.
   Picking Delayed Payroll saves `{ payOption: DELAYED, effectiveDate: null }`
   in one call. Household C (senior spouse) uses the single-person question.

## Task 5: Summary and Receipt

**Files (create):** `NsSalaryCalculator/Summary/NsSummaryStep.tsx`,
`NsSalaryCalculator/Summary/NsContactInfoForm.tsx`,
`NsSalaryCalculator/Receipt/NsReceiptStep.tsx`.

1. Summary: a card listing previously hired (Yes/No), pay choice, partial
   amount per person (Partial), pay start date (formatted like the picker
   label, or `None, Delayed Payroll`), yearly gross per person
   (`requestedGross`; Delayed: `No pay until you are fully hired`). Then
   `NsContactInfoForm` (`phoneNumber`, `emailAddress` via
   `NsAutosaveTextField`, required, yup like senior `ContactInfoForm`) only
   while `editing`; read-only text otherwise. Handles `?print=true` like the
   senior Summary (`window.print()` then clear the param).
2. Receipt: `Your New Staff Salary Request has been sent.`, a "View or print
   a copy" toggle showing the Summary read-only (pattern: senior `Receipt.tsx`
   lines 95-106), and a button back to the landing.

## Task 6: Landing page

**Files (create):** `NsSalaryCalculator/Landing/NsSalaryLanding.tsx`,
`NsSalaryCalculator/Landing/NsRequestStatusCard.tsx`,
`pages/accountLists/[accountListId]/hrTools/nsSalaryCalculator/index.page.tsx`.

1. Page: copy the senior `salaryCalculator/index.page.tsx` shell with the new
   title, `selectedId="nsSalaryCalculator"`, `UserTypeAccess
requireUserGroups={NsSalaryCalc}` (no `requireStaffAccount`).
2. Landing: run `NsSalaryLanding`. A request whose `requestType` is SENIOR
   counts as none. Order: no `user.staffAccountId` (from `useGetUserQuery`)
   -> staff account message; goal null -> goal message; no request -> intro +
   `Start Salary Request`; IN_PROGRESS -> intro + `Continue Salary Request`
   - Delete; otherwise the status card.
3. Start: `CreateNsSalaryCalculation` with `context: { suppressErrorCodes:
['NEW_STAFF_SALARY_REQUEST_INELIGIBLE'] }`; on success
   `router.push(/accountLists/${id}/hrTools/nsSalaryCalculator/${requestId})`;
   on error show `error.message` in an `Alert` on the landing.
4. Delete: confirmation dialog (pattern: senior `PendingRequestActions`,
   read only), then delete and refetch `NsSalaryLanding`.
5. Status card: status label (`Pending`, `Approved`, `Action Required`),
   the sent date (`submittedAt`, `dateFormat`), the pay choice, `View Request`
   (link to `?mode=view`), Print (link to `?mode=view&print=true`), and
   `Edit Request` (link to the request) only for ACTION_REQUIRED. No Delete
   and no Start for a sent request.

## Order

Tasks 1 and 2 first (in parallel). Then 3 and 6 (in parallel; 6 needs only
Task 2). Then 4 and 5 (in parallel; both need Task 3). Then run
`yarn test src/answer-key/MPDX-10458` and fix the code until it passes.

## Done when

- `yarn test src/answer-key/MPDX-10458` passes.
- `git diff --name-only 463d19c1d -- src/answer-key/MPDX-10458` prints
  nothing.
- `yarn lint:ts`, `yarn eslint` on changed files, `yarn prettier:check`
  clean; `yarn node ~/.claude/skills/mpdx-code-change/codescene-precheck.js`
  exit 0.
- No file under `src/components/HrTools/SalaryCalculator/` changed.
