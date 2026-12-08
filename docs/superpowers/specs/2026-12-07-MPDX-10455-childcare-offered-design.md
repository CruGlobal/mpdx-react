# MPDX-10455: Childcare question only for trainings that offer it

## Why

At the 12/7/2026 NSO UAT session (Marc, Scott, Joanna), the team said childcare
is offered only at Summer NSO. Today every questionnaire asks how many children
need childcare, and the coach's Goal Settings always shows "Number Needing
Childcare", even for trainings that have no childcare. Jeff chose a
per-training "Childcare offered" switch that the MPD Goals team turns on for
each Summer training. When it is off, the childcare question is hidden.

## What changes for people who use MPDX

- MPD Goals admins see a new "Childcare" switch in the MPD Goal Admin Table's
  training bar, next to the Questionnaire switch and deadline. It starts off
  for every training. Turning it on or off saves right away and shows a short
  message.
- OneApp coordinators see the same spot as plain text ("Offered" or "Not
  Offered"), with no switch.
- New staff whose training does not offer childcare no longer see the
  childcare question on the NSO Information step, can finish that step without
  it, and do not see a "Childcare children" row on the Summary page.
- Coaches do not see "Number Needing Childcare" in Goal Settings for a
  household whose training does not offer childcare, or for a scenario goal
  (which has no training).
- When the training does offer childcare, everything looks and works as it
  does today.
- Goal math (API, same ticket): a married household counts as a family for
  the Cru conference rate when its NSO housing is "Family with children" or
  it entered a childcare count.

## In scope

1. The Childcare switch in the Admin Table's training bar, for MPD Goals
   admins, and its read-only text for coordinators.
2. Hiding the childcare question on the questionnaire's NSO Information step
   when the training does not offer childcare, and not requiring it there for
   the step to be complete.
3. Hiding the "Childcare children" row on the questionnaire Summary when the
   training does not offer childcare.
4. Hiding "Number Needing Childcare" in Goal Settings' NSO Information section
   when the household's training does not offer childcare.

## Out of scope

- A new "kids attending" question (Jeff, 12/7: no).
- A family that commutes to NSO is not marked as having kids. Known gap, noted
  on the PR.
- Clearing a childcare count saved before the switch was turned off. It stays
  saved; it is only hidden.
- The NSO room cost (it already follows the housing choice) and any other
  question or screen.

## Acceptance criteria

1. Admin Table, MPD Goals admin, a training selected: the training bar shows a
   "Childcare" item after "Questionnaire Deadline", with a switch labeled
   "Not Offered" when off and "Offered" when on. A training that has never been
   changed shows it off.
2. Admin Table, MPD Goals admin: turning the switch on saves it and shows
   "Childcare is now offered for Summer NSO 2027." (the selected training's
   name); turning it off saves it and shows "Childcare is no longer offered for
   Summer NSO 2027." The switch's accessible name is "Childcare: Offered" or
   "Childcare: Not Offered".
3. Admin Table: if the save fails, the switch keeps its saved value and no
   success message shows.
4. Admin Table, OneApp coordinator: the "Childcare" item shows the text
   "Offered" or "Not Offered" and no switch. With no training loaded it shows
   "—".
5. Questionnaire, NSO Information step, training does not offer childcare: the
   question "If you are a parent with children in Childcare, please enter how
   many." is not shown. The housing, sessions and special needs questions are
   shown as today.
6. Questionnaire, training does not offer childcare: with every other step
   complete and housing, sessions and special needs answered but no childcare
   answer, the Form Progress ring counts the NSO Information step as done, the
   Summary page's missing-info alert does not list NSO Information, and Submit
   is enabled.
7. Questionnaire, training offers childcare: the childcare question is shown,
   and the step is not complete until it has an answer (0 counts), as today.
8. Summary, training does not offer childcare: there is no "Childcare
   children" row. Training offers childcare: the row shows the saved number,
   as today, and is flagged when blank.
9. Goal Settings, NSO Information, household's training does not offer
   childcare (or a scenario goal, which has no training and so no training
   costs for the count to change): no "Number Needing Childcare" input. Training
   offers childcare: the input shows and edits the saved number, as today.
10. Goal Settings: saving the form while the childcare input is hidden does not
    change the saved childcare number.

Risky: no

## Questions for the BA

None. Jeff decided the design on 12/7/2026 with Marc, Scott and Joanna.

## Design notes

Branches: this front-end branch is stacked on
`MPDX-10438-nso-household-transfers` (#2337, itself on #2328 and MPDX-10328);
the PR's base is that branch. Held for Marc's NSO UAT.

API (mpdx_api PR on branch `MPDX-10455-childcare-offered`, stacked on #3864):

- `NewStaffCohort.childcareOffered: Boolean!` (default false).
- Mutation `setNewStaffCohortChildcareOffered(input: { id, offered })` returning
  `newStaffCohort { id childcareOffered }`; MPD Goals admins only (same guard as
  `setNewStaffCohortQuestionnaireOpen`).
- `NewStaffQuestionnaire.childcareOffered: Boolean!` and
  `NewStaffGoalCalculation.childcareOffered: Boolean!`: the household's
  training flag; false when there is no attendee (scenario goals). On the goal
  calculation it is a top-level field, so it does not depend on
  `newStaffCohortAttendee`, which is null for non-admins.
- Codegen against the API worktree's dumped schema:
  `API_URL=../../mpdx_api-worktrees/MPDX-10455-childcare-offered/app/graphql/schema.graphql yarn gql`
  (stage does not have the fields until the API PR is on staging).

Front end:

- Admin switch: new `MpdGoalAdmin/ChildcareOfferedSwitch/` (component,
  `SetNewStaffCohortChildcareOffered.graphql`, test), a copy of
  `QuestionnaireOpenSwitch` (reads `selectedCohort` and `isGoalsAdmin` from
  `useMpdGoalAdmin`; `—` with no cohort; the global Apollo error link toasts
  failures). Add `childcareOffered` to `NewStaffCohorts.graphql`, the `Cohort`
  type and `cohortNodeToCohort` in `mpdGoalAdminHelpers.ts`, and the cohort
  mocks in `mpdGoalAdminMocks.ts`. Render it in `CohortBar.tsx` as a third
  `Stat` (label "Childcare") inside `QuestionnaireStats`, after the deadline.
- Questionnaire: add `childcareOffered` to `NewStaffQuestionnaireFields` in
  `Shared/NewStaffQuestionnaire.graphql`.
  - `NsoInformation/NsoDetails.tsx`: render the `childcareChildrenCount`
    `NumberQuestion` only when `childcareOffered`. Read the questionnaire
    via `const { questionnaire } = useNsoMpdQuestionnaire()`
    (`Shared/NsoMpdQuestionnaireContext.tsx`, as `TrainingDates.tsx` does).
  - `Shared/stepCompletion.ts`: `childcareChildrenCount` is required on the
    NSO step only when `questionnaire.childcareOffered` (mirror how
    `variantRequiredFields` adds fields; keep complexity flat for CodeScene).
  - `Summary/useSummarySections.ts`: include the "Childcare children" row only
    when `childcareOffered`. Another pane is editing this file's labels on
    MPDX-10429 (#2328); keep the change small.
- Goal Settings: add `childcareOffered` to `NewStaffGoalCalculationFields` in
  `NsGoalCalculator/GoalSettings/NewStaffGoalCalculation.graphql`; pass it to
  the sections (a `childcareOffered: boolean` on `GoalSettingsSectionProps`,
  set in `GoalSettingsForm.tsx` from the calculation); in
  `Sections/NsoInformationSection.tsx` render the "Number Needing Childcare"
  `FieldRow` only when it is true. `goalSettingsApiMapping.ts` keeps sending
  the form's `childcareChildrenCount`, which stays at its loaded value because
  no hidden input edits it, so the saved number is unchanged (criterion 10).

Test inputs:

- Cohort mock `{ name: 'Summer NSO 2027', childcareOffered: false }`, admin and
  coordinator (`isGoalsAdmin` false).
- Questionnaire mock with `nsoHousing: FamilyRoom`, `nsoSessions: Nso`,
  `nsoSpecialNeedsSupportReceived: 0`, `childcareChildrenCount: null`, and
  `childcareOffered` false / true.
- Questionnaire mock with `childcareOffered: true` and
  `childcareChildrenCount: 0` (criterion 7: 0 counts as answered).
- A failing `SetNewStaffCohortChildcareOffered` mutation mock (criterion 3).
- Goal calculation mock with `childcareChildrenCount: 2` and `childcareOffered`
  false / true; criterion 10 checks the save input still carries `2`.

Existing fixtures to update (generated mocks fill a new boolean from a fixed
seed, so it may come out false and break today's childcare tests): set
`childcareOffered: true` in `newStaffQuestionnaireMock`
(`NsoMpdQuestionnaireTestWrapper.tsx`), `completeSingle`
(`stepCompletion.test.ts`), `defaultGoalCalculationMock`
(`NsGoalCalculatorTestWrapper.tsx`), and the `GoalSettingsSectionProps`
literals in `HealthcareInformationSection.test.tsx`,
`FinancialInformationSection.test.tsx`, `NsoInformationSection.test.tsx`,
`ContactInformationSection.test.tsx` and `GoalSettingsPreviewContext.test.tsx`.

Checked, no other place shows or requires the count: `goalSettingsCompletion.ts`,
`GoalSettingsMissingFields`, Review/Present content, answer keys. Print All
renders on the server (API).
