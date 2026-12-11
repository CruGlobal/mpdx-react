# MPDX-10458: New staff send their first salary request from MPDX

## Why

Part 1 (MPDX-10254) gave coaches and new staff the New Staff Salary
Calculation PDF from the New Staff goal. Today the new staff member still
fills in the pay part by hand and turns it in on paper at NSO. Marc Woodruff
asked for an online form, like the senior staff Salary Calculation Form, that
sends the request to Staff Accounting (SAA) and HCM. He wants it ready for his
testing in mid-January, before Winter NSO (Jan 28 to Feb 7, 2027).

The API side is mpdx_api#3895. The SAA side (auto-approval, sending pay to
HCM) is a separate PR. This spec is the web side.

Payroll's doc "Payroll Options for RMO New Staff" (12/11) says a married
couple each make their own pay choice. So each joining person answers the
hired-before question and picks Full, Partial or Delayed for themselves
(mpdx_api#3895 and SAA #762 store one choice per person since 12/11).

## What changes for people who use MPDX

- New staff raising their initial support (including new international staff
  and new staff on a stint) see a new HR Tools item, "New Staff Salary
  Calculation Form". They see it even if they have not yet confirmed their
  staff group in MPDX, since new staff often reach NSO before doing that (the
  NSO questionnaire works the same way). Senior staff and everyone else do
  not see it. The form also has an on/off switch in the API (Jeff, 12/9): it
  is on in staging and off in production until Marc's testing passes. While
  it is off, nobody sees the item or can open the form.
- Its first page explains the form and has a "Start Salary Request" button.
  If they can't send one yet, it says why instead of showing the button:
  - their New Staff goal has not been sent to them yet, or
  - Staff Accounting has no staff account for them yet.
- The form has five steps:
  1. **Your Information:** their name (and a joining spouse's name), their
     location from the goal, and one question per joining person: has Cru
     hired them before, for example as an intern or part-time field staff?
  2. **Salary Calculation:** lines 1 to 15 of the New Staff Salary
     Calculation Form, filled in from their sent New Staff goal, with one
     column per joining person. They can't change these numbers here. A note
     says to ask their MPD coach to change the goal if a number is wrong.
  3. **Pay While Raising Support:** each joining person picks how they want
     to be paid until they report. A joining spouse makes their own choice,
     which can differ from the user's:
     - **Full Pay:** their full gross salary (line 15).
     - **Partial Pay:** they type their own yearly amount (line 16). It must
       be at least $1,200 and no more than that person's line 11. Lines 17 to
       20 fill in once the amount is saved.
     - **Delayed Payroll:** only offered to a person Cru has never hired. It
       shows Marc's explanation.
       Unless every joining person picks Delayed Payroll, they also pick one
       pay start date from the upcoming payroll dates.
  4. **Summary:** what they chose and the yearly gross that will be sent, plus
     their phone number and email (filled in from HCM, editable). The Submit
     button sends the request.
  5. **Receipt:** confirms it was sent and shows a copy they can print.
- After sending, the HR Tools page shows the request's status (Pending,
  Approved, or Action Required) with View and Print. There is no button to
  start another request and no way to cancel a sent one: later changes go
  through their MPD coach. If Staff Accounting sends it back (Action
  Required), they can edit it and send it again. A draft they have not sent
  can be continued or deleted.
- Layout, at phone width, laptop width with the menu open, and wide screens:
  the line tables keep the label column at half the width and one amount
  column per joining person; amounts never wrap or get cut off, long labels
  wrap onto more lines; each line number stays in front of its label. On
  step 3 each joining person's choice and its details sit in their own
  section, one under the other. The form is never wider than the senior
  form (800px).
- The senior staff Salary Calculation Form looks and works as it does today.

## In scope

1. The HR Tools menu item and its page, shown only to new staff.
2. The landing page: start, continue or delete a draft, the two "can't send
   yet" messages, and the status of a sent request.
3. The five steps above, saving each answer as it is entered.
4. The rules for the pay choice, the partial amount and the pay start date.
5. Submitting, the receipt, and viewing or printing a sent request.

## Out of scope

- Changing the salary numbers from the goal (the MPD coach edits the goal).
- Any change to the senior staff form.
- SAA's side: auto-approval, the HCM pay update, emails to Payroll.
- A second request, or canceling a sent one (changes go through the MPD
  coach).
- Building the on/off switch itself: it lives in the API (mpdx_api#3895).
- A new staff member who reports and becomes senior staff while a draft is
  still open: they delete the draft to start a senior request (API note).

## Acceptance criteria

Test household A (the API's paper-form example): single new staff member
"Avery Lee", location "Philadelphia, PA", line 10 $69,348, line 11 $42,776,
line 15 $56,115, standard 403(b) rate 7% (line 9), own 403(b) rate 7%
(lines 14 and 19), SECA rate 22%.
Test household B: married, both joining: "Avery Lee" as above and "Jordan
Lee" with line 11 $30,000, line 15 $40,667, standard rate 7%, own rate 10%.
Test household C: married, "Avery Lee" joining and a senior staff spouse
"Sam Lee" who is not joining (the goal's spouse-joining answer is No).
Payroll (Grace, 12/9) counts Avery as senior staff, so Avery uses the senior
Salary Calculation Form, not this one.
Test household D: as household A, but line 11 is $0.
Unless a criterion says otherwise, the user is a US staff member in the New
Staff group, with a staff account and a sent New Staff goal.

1. HR Tools menu: a New Staff member sees "New Staff Salary Calculation
   Form", whether or not they have confirmed their staff group. A New
   International Staff member and a New Staff Stint member see it too. Senior
   Staff, Intern and Paid With Designation members do not, and opening its
   address directly shows the usual "limited access" page.
   With the API's switch off (the API says the person can't use the form), a
   New Staff member does not see the item, and opening either page directly
   shows the "limited access" page. If that answer can't be loaded, the item
   stays hidden and no error message pops up on every page.
2. Landing, no request yet: shows "Fill out this form to choose how you are
   paid while you raise support. Your salary comes from your New Staff goal."
   and a "Start Salary Request" button. Pressing it creates a new staff
   request and opens step 1.
3. Landing, no staff account: shows "Your staff account is not set up yet, so
   this request cannot be sent. Please email HR@cru.org." and no Start
   button.
4. Landing, the household's New Staff goal not sent yet: shows "Your New
   Staff goal has not been sent to you yet." and no Start button.
   4a. Landing, household C: shows "Your spouse is senior staff, so you are paid
   as senior staff too. Please use the Salary Calculation form instead of this
   one." and no Start or Continue button. The API refuses to create, change or
   send a new staff request for this household with the same message.
5. Landing: if pressing Start is refused (for example, the goal was unsent in
   the meantime), the refusal's message shows on the landing and the form
   does not open.
6. Landing, a draft in progress: the button reads "Continue Salary Request"
   and opens the draft. A Delete action removes the draft after a
   confirmation, and the landing then shows the Start button again.
7. Step 1, household A: shows "Avery Lee", "Philadelphia, PA", and the
   question "Has Cru ever hired you before, for example as an intern or
   part-time field staff?" with Yes and No. The answer saves. Continue is
   blocked until it is answered.
8. Step 1, household B: shows both names and two questions, "Has Cru ever
   hired you before, for example as an intern or part-time field staff?" and
   "Has Cru ever hired Jordan before, for example as an intern or part-time
   field staff?". Each answer saves on its own. Continue is blocked until
   both are answered. Household A sees only the first question.
9. Step 2, household A: shows, in order, with the paper form's line numbers
   and labels: 1 Annual Base, 2 Additional Salary (the multiplier, e.g.
   "1.4") and Base x Individual Multiplier (dollars), 3 Subtotal, 4
   Geographic Adjustment (the location and its multiplier, then dollars), 5
   Tenure, 6 Subtotal, 7 SECA with the rate in the label ("Line 6 x 22%"), 8
   Subtotal, 9 403(b) Contribution (7%), 10 Maximum Allowable Salary ($69,348),
   11 Salary ($42,776), 12 SECA ("Line 11 x 22%"), 13 Subtotal, 14 403(b)
   Contribution (7%), 15 Gross Salary ($56,115), and Salary Cap (lesser of
   line 15 or line 10). Dollar amounts are whole dollars. There is no
   approval row and no housing allowance row. No value can be edited. The
   note reads "These numbers come from your New Staff goal. If one is wrong,
   ask your MPD coach to change your goal."
10. Step 2, household B: two columns, "Avery" and "Jordan". Jordan's line 9
    shows 7% and line 14 shows 10%.
11. (Removed 12/9: household C can no longer use this form; see 4a.)
12. Step 3, previously hired = No: the choices are Full Pay, Partial Pay and
    Delayed Payroll. Previously hired = Yes: only Full Pay and Partial Pay,
    and the text "Only staff who have never been hired by Cru can choose
    Delayed Payroll." shows under them. In household B this holds for each
    person on their own: Jordan answered Yes and Avery No shows Delayed
    Payroll under Avery's question ("How do you want to be paid while you
    raise support?") but not under Jordan's ("How does Jordan want to be
    paid while you raise support?").
13. Step 3, household A, Full Pay: shows "$56,115" as the yearly gross salary
    to be sent, and a pay start date picker with the upcoming payroll dates.
    Continue is blocked until a date is picked.
14. Step 3, household A, Partial Pay: one yearly amount input. $1,199 shows
    "Partial salary must be at least $1,200" and is not saved. $42,777 shows
    "Partial salary cannot be more than your line 11 salary ($42,776)" and is
    not saved. $20,000 saves, and lines 17 to 20 then show $4,400, $24,400, 7%
    and $26,237. Before any amount is saved, lines 17, 18 and 20 show "—".
    Continue is blocked until the amount is valid and a pay start date is
    picked.
15. Step 3, household B, both Partial Pay: one input per person. Jordan
    $30,001 shows "Partial salary cannot be more than Jordan's line 11 salary
    ($30,000)". Jordan's line 19 shows 10%. Continue is blocked until both
    amounts are valid. Avery Partial and Jordan Full: only Avery's input
    shows, and Jordan's yearly gross to be sent shows $40,667. Picking a
    choice for Jordan saves it as Jordan's own choice, and Avery's choice
    stays as it was.
16. Step 3, Delayed Payroll: shows exactly "Only staff who have never been
    hired by Cru can choose Delayed Payroll. It means you are not fully hired
    yet, so you won't receive a paycheck or Cru benefits, and you must show
    proof of health coverage from another source." The yearly gross shows
    "No pay until you are fully hired". No pay start date picker. Continue is
    allowed. Household B: the picker hides only when both Avery and Jordan
    picked Delayed Payroll. Avery Delayed and Jordan Full still shows the
    picker, and Continue is blocked until a date is picked. A person picking
    Delayed Payroll clears a saved date only when that makes everyone
    Delayed.
    16a. Step 3, household D (or household B with a $0 line 11 for Jordan): Full
    Pay and Partial Pay show "Salary cannot be $0 unless you choose Delayed
    Payroll." under that person's choice and Continue is blocked. Delayed
    Payroll for that person is allowed. The API refuses to send the same
    request with the same message (Payroll, 12/9).
17. Changing a person's step 1 answer to Yes after they picked Delayed
    Payroll clears that person's pay choice only, and step 3 asks them for a
    choice again.
18. Step 4: lists each person's previously-hired answer and pay choice, the
    partial amount for each person who picked Partial, the pay start date
    (or "None, Delayed Payroll" when everyone picked it), and the yearly
    gross to be sent per person ($56,115 for Full,
    $26,237 for Partial $20,000, "No pay until you are fully hired" for
    Delayed), then phone and email inputs. A blank phone or email shows the
    field's error and blocks Submit.
19. Submit: a dialog asks "Are you ready to send your New Staff Salary
    Request?"; confirming sends it and the Receipt step shows "Your New Staff
    Salary Request has been sent." If sending fails (test: the submit
    returns an error "Something went wrong"), an error message shows and the
    form stays on Summary with nothing lost.
20. After sending, the landing shows the status (Pending, Approved or Action
    Required), the date it was sent, the pay choice (and the spouse's pay
    choice for a joining couple), and View and Print. No
    Start button and no Delete. Action Required also shows Edit, which
    reopens the form.
21. Viewing a sent request shows the Summary read-only, with no inputs.
22. The senior staff Salary Calculation Form's existing tests pass
    unchanged.
23. Every new piece of text is translated through the usual translation
    setup.

Risky: no

## Questions for the BA

None new. The defaults D1 to D7 (API plan) stand until Marc's January testing
and Payroll's answers (sent 12/9); each lives in one place so a change is
small.

## Design notes

### API (mpdx_api#3895, not on staging yet)

- `createSalaryRequest(input: { requestType: NEW_STAFF })`. Refusals come back
  as a GraphQL error with code `NEW_STAFF_SALARY_REQUEST_INELIGIBLE` and the
  message to show (not new staff / no staff account / "Your New Staff goal
  has not been sent to you yet").
- `SalaryRequest.requestType` (`SENIOR` | `NEW_STAFF`), `previouslyHired`,
  `payOption` (`FULL` | `PARTIAL` | `DELAYED`), `partialSalary`,
  `spousePreviouslyHired`, `spousePayOption`, `spousePartialSalary`
  (12/11: the joining spouse's own answers; "spouse" is always the other
  person, and these apply only when `spouseNewStaffCalculations` is
  non-null), `newStaffCalculations`, `spouseNewStaffCalculations`
  (`NewStaffSalaryCalculations`, lines 1-20; null spouse = no joining
  spouse). Each column's `requestedGross` follows that person's own choice:
  line 15 for Full and before a choice, line 20 for Partial (null until an
  amount is saved), 0 for Delayed. Line 20 shows
  `tempGross`. `tempSalary`/`tempSeca`/`tempWithSeca`/`tempGross` are null
  until a partial amount is saved.
- Senior-only fields: `calculations`, `spouseCalculations`, `splitCapRequired`,
  `progressiveApprovalTier`, `progressiveApprovalTierReason` run the senior
  HCM calculator (`salary_request_type.rb`). No new staff query or mutation
  result may ask for them.
- Update input takes `previouslyHired`, `payOption`, `partialSalary`,
  `spousePreviouslyHired`, `spousePayOption`, `spousePartialSalary`,
  `effectiveDate`, `phoneNumber`, `emailAddress`. The model refuses DELAYED
  per person for someone hired before; submit requires each joining
  person's answers and needs `effectiveDate` unless everyone is DELAYED. The
  model only refuses a partial under 1,200 ("must be greater than or equal to
  1200"); the over-line-11 check runs at submit with a different message. So
  the web owns both messages in AC14/15, and its max is the cent value of
  `newStaffCalculations.salary` (the message shows cents only when the value
  has cents).
- `deleteSalaryRequest` destroys an in-progress request and cancels a pending
  one in SAA; the new staff landing offers it for IN_PROGRESS only.
- `hcm.newStaffSalaryRequestEligible` is the API's on/off switch; the web
  gates on the user group and on this field (see "The API switch" below).
- Codegen: stage lacks the fields until #3895 is on staging. Convert the API
  branch's `app/graphql/schema.graphql` to introspection JSON
  (`graphql`'s `buildSchema` + `introspectionFromSchema`, run with
  `yarn node -e` inside the worktree) and run `API_URL=<json> yarn gql`. CI
  needs #3895 on the staging API.
- API follow-up (not this PR, told to Manager): `latest_effective` includes
  an approved new staff request, so the senior landing would ask
  `calculations` on it once the person becomes senior.

### Web: a separate tree, built on the shared framework

The senior form is tied to senior-only fields in its provider, fragment,
update mutation, StepNavigation (`applyMonthlyGoal`, caps, tier dialog),
landing cards (`useLandingData`) and links. Switching on request type inside
it would touch most senior files. So the new form is its own tree,
`src/components/HrTools/NsSalaryCalculator/`, like the three goal calculators,
and reuses only shared, type-free pieces: `PanelLayout`, `StepsList`,
`useStepList` (new `FormEnum.NsSalaryCalc` in
`Shared/CalculationReports/Shared/sharedTypes.tsx`, five titles in
`useStepList.ts`), `AutosaveForm` and `useAutoSave` from
`src/components/Shared/Autosave`, the `StepCard` styled card only (not
`StepTableHead`, which calls `useSalaryCalculator`; write an NS table head
from the NS provider), `useEffectiveDateOptions` (needs only
`PayrollDates.graphql`), `amount()` from `src/lib/yupHelpers`,
`useTrackMutation`, `HcmUnavailableAlert`. There is no shared
AutosaveTextField: add `NsSalaryCalculator/Autosave/AutosaveTextField.tsx`
on `useAutoSave`, the way `PdsGoalCalculator/Shared/Autosave` does.
No senior file changes except the shared hooks below.

- Gate: `useIneligibleByGroup` gets `inNsSalaryCalcIneligibleGroup` (same
  value as `inNsGoalCalcIneligibleGroup`; alias it);
  `RequiredUserGroupEnum.NsSalaryCalc` in `UserTypeAccess`; a shared
  `useNsSalaryCalculatorAccess` hook used by the nav item in
  `useHrToolsNavItems.ts` (`id: 'nsSalaryCalculator'`). Hidden only by
  `DISABLE_NEW_REPORTS` and user type, like `useNsoMpdQuestionnaireHidden`.
  Do not copy `useNsGoalCalculatorAccess`: it calls `useReportsDisabled`,
  which hides tools until the user confirms their group (`user_type_verified`)
  and would break AC1. `UserTypeAccess` itself does not read that option. No
  env flag, no `next.config.ts` change.
- The API switch (Jeff, 12/9): `hcm { newStaffSalaryRequestEligible }` is
  false for everyone while mpdx_api's `new_staff_salary_request` flag is off,
  and true for new staff while it is on. `useNsSalaryCalculatorAccess` also
  requires `hcm[0].newStaffSalaryRequestEligible === true`. Read it through the
  existing `Hcm` query (`Shared/HcmData/Hcm.graphql`: add the field there;
  `useHcmQuery()` with no variables, `skip` unless the user's base group is
  New Staff), not a new `hcm` query: `Hcm` has no id, so a second selection of
  the same root field could overwrite the cached list the other HR Tools
  pages read. Pass `context: { suppressErrorCodes: ['HCM_UNAVAILABLE',
...HANDLED_HCM_ERROR_CODES] }` and treat an error or loading as not
  eligible (hidden), so the menu never toasts. Both pages show
  `LimitedAccess` when the hook says no (developer bypass still applies, as
  for every HR Tools item).
- Pages: `pages/accountLists/[accountListId]/hrTools/nsSalaryCalculator/index.page.tsx`
  (landing) and `[calculationId]/index.page.tsx`, shaped like the
  `salaryCalculator` pages (`blockImpersonatingNonDevelopers`, `MultiPageMenu
selectedId="nsSalaryCalculator"`), `requireUserGroups={NsSalaryCalc}`, no
  `requireStaffAccount` (the landing shows the D7 message).
- Fragment `NsSalaryRequestFields`: id, requestType, status, effectiveDate,
  location, previouslyHired, payOption, partialSalary,
  spousePreviouslyHired, spousePayOption, spousePartialSalary, phoneNumber, emailAddress, submittedAt, updatedAt,
  newStaffCalculations/spouseNewStaffCalculations { all fields }. Queries
  `NsSalaryCalculation(id)`; mutations `UpdateNsSalaryCalculation` (returns
  the fragment; optimistic response merges only the changed fields),
  `SubmitNsSalaryCalculation`, create with `requestType: NEW_STAFF`.
- Provider `NsSalaryCalculatorProvider`: the request, the `hcm` query (names;
  spouse = `hcm[1]` when `spouseNewStaffCalculations` is non-null, no
  `salaryRequestEligible` filter), steps, `editing` (IN_PROGRESS or
  ACTION_REQUIRED and not `mode=view`), save and track. A request whose
  `requestType` is SENIOR shows the load error, not the form.
- Landing data: `newStaffGoalCalculation(accountListId) { id }` (non-null for
  staff only once sent; a goals admin who is also new staff could see an
  unsent one, and then AC5 covers the API refusal), `user.staffAccountId`,
  and `latestSalaryRequest(status: [IN_PROGRESS, PENDING, APPROVED,
ACTION_REQUIRED])` with `requestType` and `spousePayOption`; a SENIOR result counts as none. A
  new status card (not `PendingRequestCard`, which loads senior data):
  status, sent date, pay choice, View, Print, Edit for ACTION_REQUIRED, Delete
  for IN_PROGRESS only (refetches the new staff landing).
- Start: create with `context: { suppressErrorCodes:
['NEW_STAFF_SALARY_REQUEST_INELIGIBLE'] }`; show `error.message` inline.
- Labels the answer keys rely on: step headings are the step names without
  numbers ("Your Information", ..., "Summary"); the Receipt shows the sent
  message (no fixed heading); the date select is labeled "Pay start date";
  each partial input is labeled "<First name>'s partial salary (line 16)".
  Line 2's multiplier is `1 + multiplierIncrement` (e.g. 1.4). The max
  message says "your" for the signed-in person and "<First name>'s" for the
  spouse (the API swaps columns when the spouse signs in). Picking Delayed
  saves `{ payOption: DELAYED, effectiveDate: null }` so no stale date goes
  to SAA, but only when that makes every joining person DELAYED; the
  spouse's choice saves as `spousePayOption`. The Summary shows the date the picker shows (the payroll process
  date label). Phone and email are prefilled by the API at create.
- Step 1 Yes/No and step 3 pay choice: radio groups that save on change via
  `updateNsSalaryCalculation` and call the `AutosaveForm`
  `markValid`/`markInvalid` themselves (`useAutoSave` only handles strings
  and numbers). One group per joining person; the spouse's save
  `spousePreviouslyHired` / `spousePayOption`. Flipping a person to Yes while
  they are DELAYED saves `{ previouslyHired: true, payOption: null }` (or the
  spouse pair) in one update.
- Pay rules in one helper `NsSalaryCalculator/payRules.ts`: each joining
  person's own answers, allowed options from that person's
  `previouslyHired`, `PARTIAL_MINIMUM = 1200`, max per person, date required
  unless every joining person is DELAYED, step-complete checks per person.
- Continue: one `AutosaveForm` around the whole form (as `SalaryCalculator.tsx`
  does). Continue is enabled by the `payRules` step-complete check for the
  current step, ANDed with `allValid` only on steps with text inputs (step 2
  has none, and `allValid` stays false until a field registers).
- Enum names in generated types: `SalaryRequestFormType`,
  `SalaryRequestPayOption`. Line 9 = `capPercentage403b`, lines 14 and 19 =
  `percentage403b`.
- Lines come from the server (no client math; HrTools CLAUDE.md rule for NS).
  Row list mirrors `salary_calc_pdf_generator.rb` lines 1-15 and Salary Cap,
  without Contribution Type, the approval row and the MHA row; lines 16-20
  use `percentage403b` on 19 (D1) and `secaFraction` in the 7/12/17 labels.
- Submit: `SubmitNsSalaryCalculation` (no MHA, no `applyMonthlyGoal`); the
  API's error goes through the global snackbar as today, and the step stays
  put. Print: `?mode=view&print=true` + `window.print()` as the senior
  Summary does. Back link and discard go to `nsSalaryCalculator`.
- Size: pr-guard may ask for a split. If so, PR A = gate, landing, steps 1-3;
  PR B (stacked) = summary, receipt, submit, status card.

### Test inputs

API fixture `spec/services/request_forms/new_staff_salary_calculator_spec.rb`:
location "Philadelphia, PA" (multiplier 0.28), line 11 42,776 (has cents;
test the max with an exact cent value too), line 10 69,348, line 15 56,115;
partial 20,000 gives 4,400 / 24,400 / 7% / 26,236.56 (shown $26,237). Spouse
example: 10% own rate vs 7% standard; spouse partial 10,000. Senior spouse:
`spouseNewStaffCalculations: null`. Statuses: IN_PROGRESS, PENDING, APPROVED,
ACTION_REQUIRED. Groups: NewStaff, NewInternationalStaff, NewStaffStint see
it; SeniorStaff, Intern, PaidWithDesignation do not. Submit refusals:
`SalaryRequest#raise_submit_errors` raises a plain RuntimeError ("Could not
submit salary request: ...") that `mpdx_schema.rb` does not rescue, so the
web gets a generic error, as the senior form does today (API follow-up, told
to Manager).
