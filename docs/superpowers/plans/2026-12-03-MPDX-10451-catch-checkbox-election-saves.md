# MPDX-10451 Catch Two More HR Tools Saves Implementation Plan

> **For Claude:** built through the repo's `/implement` workflow (builder agents write app code only; the checker writes unit tests).

**Goal:** A failed save from the Salary Calculator checkbox hook or the ASR 403(b) question no longer becomes an unhandled promise rejection.

**Architecture:** Add `.catch(() => {})` at the two call sites, with the comment the earlier fixes used (MPDX-10394, #2153, `useAutosave` #2132). The shared save functions keep rejecting, so other callers that await them still see the error. The global Apollo error link keeps showing the error to the user.

**Tech Stack:** React, Formik, Apollo Client, Jest + Testing Library.

Spec: `docs/superpowers/specs/2026-12-03-MPDX-10451-catch-checkbox-election-saves-design.md`
Answer keys: `src/answer-key/MPDX-10451/` (commit `2f96c8cb0`)

---

### Task 1: Catch the checkbox save

**Files:**

- Modify: `src/components/Shared/Autosave/useAutosaveCheckbox.ts:21-23`

**Step 1: Confirm red**

Run: `yarn test src/answer-key/MPDX-10451/AutosaveCheckbox.test.tsx`
Expected: the two "when the save fails" tests FAIL with "Save failed" (unhandled rejection).

**Step 2: Catch it**

```ts
if (newValue !== value) {
  // The global Apollo error link already shows and reports mutation errors.
  // Catch them here so RUM doesn't also log an unhandled rejection.
  saveValue(newValue).catch(() => {});
}
```

**Step 3: Run**

Run: `yarn test src/answer-key/MPDX-10451/AutosaveCheckbox.test.tsx src/components/HrTools/SalaryCalculator/Autosave`
Expected: PASS.

### Task 2: Catch the 403(b) election save

**Files:**

- Modify: `src/components/HrTools/AdditionalSalaryRequest/CompleteForm/Deduction/ElectionTypeQuestion.tsx:41-48`

**Step 1: Confirm red**

Run: `yarn test src/answer-key/MPDX-10451/ElectionTypeQuestion.test.tsx`
Expected: "catches a failed save of the 403(b) choice" FAILS with "Server error".

**Step 2: Catch it**

```tsx
setFieldValue('electionType403b', value);
// The global Apollo error link already shows and reports mutation errors.
// Catch them here so RUM doesn't also log an unhandled rejection.
saveField({ electionType403b: value }).catch(() => {});
```

**Step 3: Run**

Run: `yarn test src/answer-key/MPDX-10451 src/components/HrTools/AdditionalSalaryRequest/CompleteForm/Deduction`
Expected: PASS.

### Task 3: Check and commit

Run: `yarn eslint <both files> && yarn tsc --noEmit`, then commit both files: "Catch failed checkbox and 403(b) saves".

Don't change `useSaveField` in either tool, the shared `useAutosave`, or any test.

### Task 4 (checker): unit tests

Next to each file, a test that a rejected save is caught: `src/components/Shared/Autosave/useAutosaveCheckbox.test.tsx` (new) and the existing `Deduction.test.tsx` or a focused new file for the 403(b) question.
