# MPDX-10455 Childcare only for trainings that offer it: build plan

Spec: `docs/superpowers/specs/2026-12-07-MPDX-10455-childcare-offered-design.md`
Answer keys: `src/answer-key/MPDX-10455/` (do not touch).

Generated GraphQL types come from the API branch's schema. After editing any
`.graphql` file, regenerate with:

```bash
API_URL=/private/tmp/claude-503/-Users-jeff-clay-github-mpdx-api/b2d2f169-48e2-4639-95c0-928a4cd6a641/scratchpad/api-schema.json yarn gql
```

Builders write no tests and edit no test files (the checker updates fixtures).

## Task A: Admin Table switch (AC1-AC4)

1. `src/components/HrTools/MpdGoalAdmin/NewStaffCohorts.graphql`: add
   `childcareOffered` to the `newStaffCohorts` nodes, next to
   `questionnaireOpen`.
2. `MpdGoalAdmin/mpdGoalAdminHelpers.ts`: add `childcareOffered: boolean` to
   `Cohort` (doc comment: "Whether this training offers childcare, which shows
   the questionnaire's childcare question.") and map it in `cohortNodeToCohort`.
3. `MpdGoalAdmin/mpdGoalAdminMocks.ts`: add `childcareOffered: false` to each
   cohort node in the exported cohort mocks (not a test file; needed for the
   typecheck).
4. New `MpdGoalAdmin/ChildcareOfferedSwitch/SetNewStaffCohortChildcareOffered.graphql`:
   ```graphql
   mutation SetNewStaffCohortChildcareOffered(
     $input: NewStaffCohortSetChildcareOfferedMutationInput!
   ) {
     setNewStaffCohortChildcareOffered(input: $input) {
       newStaffCohort {
         id
         childcareOffered
       }
     }
   }
   ```
5. New `MpdGoalAdmin/ChildcareOfferedSwitch/ChildcareOfferedSwitch.tsx`, a copy
   of `QuestionnaireOpenSwitch.tsx` with:
   - `offered = !!selectedCohort?.childcareOffered`; status
     `offered ? t('Offered') : t('Not Offered')`.
   - variables `{ input: { id: selectedCohort.id, offered: checked } }`.
   - toasts `t('Childcare is now offered for {{training}}.', ...)` and
     `t('Childcare is no longer offered for {{training}}.', ...)`.
   - switch aria-label `t('Childcare: {{status}}', { status })`.
   - doc comment: "Turns childcare on or off for the selected training;
     read-only for coordinators."
6. `MpdGoalAdmin/CohortBar/CohortBar.tsx`: in `QuestionnaireStats`, add a third
   `<Stat label={t('Childcare')}><ChildcareOfferedSwitch /></Stat>` after the
   deadline. Update the component's doc comment ("The training's questionnaire
   switch, deadline and childcare switch.").

## Task B: Questionnaire (AC5-AC8)

1. `NsoMpdQuestionnaire/Shared/NewStaffQuestionnaire.graphql`: add
   `childcareOffered` to `NewStaffQuestionnaireFields` (alphabetical spot,
   after `childcareChildrenCount`).
2. `NsoInformation/NsoDetails.tsx`: `const { questionnaire } =
useNsoMpdQuestionnaire();` (from `../Shared/NsoMpdQuestionnaireContext`) and
   render the childcare `NumberQuestion` only when
   `questionnaire?.childcareOffered`.
3. `Shared/stepCompletion.ts`: drop `'childcareChildrenCount'` from the NSO
   base list; add it to the NSO step's required fields only when
   `questionnaire.childcareOffered`. Keep `getRequiredFields` flat for
   CodeScene (no nested ifs, no condition with 2+ `&&`/`||`), e.g. a small
   helper that returns the conditional fields per step.
4. `Summary/useSummarySections.ts`: include the "Childcare children" row only
   when `childcareOffered` (destructure it with the other fields). Keep the
   edit small; another branch edits labels in this file.

## Task C: Goal Settings (AC9-AC10)

1. `NsGoalCalculator/GoalSettings/NewStaffGoalCalculation.graphql`: add
   `childcareOffered` to `NewStaffGoalCalculationFields` next to
   `childcareChildrenCount`.
2. `GoalSettings/goalSettingsSectionProps.ts`: add
   `/** Whether the household's training offers childcare; false for scenario goals. */
childcareOffered: boolean;`.
3. `GoalSettings/GoalSettingsForm.tsx`: set
   `childcareOffered: calculation.childcareOffered` in the section props.
4. `Sections/NsoInformationSection.tsx`: take `childcareOffered` from props and
   render the "Number Needing Childcare" `FieldRow` only when it is true. No
   change to `goalSettingsApiMapping.ts` (the hidden value is still sent
   unchanged).

## After the build

- `yarn extract` for the new strings (`Childcare`, `Offered`, `Not Offered`,
  `Childcare: {{status}}`, the two toasts) into translation.json.
- Answer keys, nearby tests, `yarn tsc`, eslint, CodeScene precheck.
