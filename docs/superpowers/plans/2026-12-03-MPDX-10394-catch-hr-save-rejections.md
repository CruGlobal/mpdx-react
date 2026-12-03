# MPDX-10394 Catch Failed HR Tools Saves Implementation Plan

**Goal:** Failed saves in the listed HR tools no longer leave unhandled promise
rejections, and a failed ASR "Continue" keeps the user on step 1 with an error
snackbar.

**Architecture:** Add `.catch(() => {})` to each fire-and-forget save, with
the comment #2153 used (the global Apollo error link already shows and reports
the error). Wrap the ASR `createRequest` call in `try/catch` and show a
snackbar on failure.

**Tech Stack:** React, Apollo, notistack, Jest + Testing Library.

Spec: `docs/superpowers/specs/2026-12-03-MPDX-10394-catch-hr-save-rejections-design.md`
Answer keys: `src/answer-key/MPDX-10394/` (commit c4cc9644f)

Builders write app code only. They never write or edit a test, and touch
nothing in `src/answer-key/MPDX-10394/`. The checker writes the unit tests
after the build.

The comment to copy (from `HouseholdExpensesHeader.tsx`):

```ts
// The global Apollo error link already shows and reports mutation errors.
// Catch them here so RUM doesn't also log an unhandled rejection.
```

Use it once per file, at the first catch; later catches in the same file
don't repeat it.

---

### Task 1: Goal Calculator Information forms

**Files:**

- Modify: `src/components/HrTools/GoalCalculator/CalculatorSettings/Categories/InformationCategory/InformationCategoryForm/InformationCategoryPersonalForm.tsx`
  (`saveField({ benefitsPlan: null })` in the effect, about line 104; the
  Geographic Location `onChange`, about line 165)
- Modify: `.../InformationCategoryForm/InformationCategoryFinancialForm.tsx`
  (the SECA select `onChange`, about line 114)

**Step 1:** Add `.catch(() => {})` to each of the three `saveField(...)` calls.

### Task 2: `useCustomAutosave`

**Files:**

- Modify: `src/components/HrTools/Shared/CalculationReports/CustomAutosave/useCustomAutosave.ts`
  (`onBlur`, the `saveValue(null)` and `saveValue(parsedValue)` calls, about
  lines 126 and 133)

**Step 1:** Add `.catch(() => {})` to both calls, matching `useAutosave.ts`
(#2132). Keep `setLastSaved` where it is.

### Task 3: New Staff questionnaire debt answer

**Files:**

- Modify: `src/components/HrTools/NsoMpdQuestionnaire/FinancialInformation/DebtQuestions.tsx`
  (`handleHasDebtChange`, the `saveField({...})` call, about lines 66-70)

**Step 1:** Add `.catch(() => {})` to the `saveField` call.

### Task 4: ASR Continue

**Files:**

- Modify: `src/components/HrTools/AdditionalSalaryRequest/RequestPage/RequestPage.tsx`
  (`handleContinue`, about lines 72-96)

**Step 1:** Get `enqueueSnackbar` from `useSnackbar()` (notistack), as
`AdditionalSalaryRequestContext.tsx` does.

**Step 2:** Wrap the `await trackMutation(createRequest(...))` call in
`try/catch`. On failure, call
`enqueueSnackbar(t("We couldn't start your request. Please try again."), { variant: 'error' })`
and `return`, so `setPageType`, `setIsNewAsr` and `handleNextStep` don't run.
Keep the success path exactly as it is. Keep the change small; another PR
(MPDX-10443) is also changing ASR files.

**Step 3:** `t()` is enough for the new string. Don't touch `public/locales/`
(Crowdin owns it).

### Task 5: Verify

`yarn test src/answer-key/MPDX-10394` plus the test files next to each changed
file, `yarn eslint` on the changed files, and `yarn lint:ts`. If an existing
test fails, report it; don't edit it.
