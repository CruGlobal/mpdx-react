# MPDX-10392 Enter Can't Save a Negative Monthly Budget Implementation Plan

**Goal:** Pressing Enter in the Household Expenses "Total monthly budget"
override field follows the same rule as the Save button: a negative amount
saves nothing and the field stays open with its error.

**Architecture:** One guard at the top of `handleDirectInputSave` in
`HouseholdExpensesHeader.tsx`. Both the Save button and the Enter handler call
it, so both follow the rule.

**Tech Stack:** React, MUI v7, Apollo, Jest + Testing Library.

Spec: `docs/superpowers/specs/2026-12-03-MPDX-10392-household-enter-negative-design.md`
Answer keys: `src/answer-key/MPDX-10392/` (commit 9a94da6c5)

Builders write app code only. They never write or edit a test, and touch
nothing in `src/answer-key/MPDX-10392/`. The checker writes the unit tests
after the build.

---

### Task 1: Guard `handleDirectInputSave`

**Files:**

- Modify: `src/components/HrTools/GoalCalculator/HouseholdExpenses/HouseholdExpensesHeader.tsx`
  (`handleDirectInputSave`, about lines 121-124)

**Step 1:** Return early when `directInputInvalid` is true, before
`setDirectInput` and `setEditing(false)`:

```tsx
const handleDirectInputSave = () => {
  // Enter calls this too, so it must follow the same rule as the Save button
  if (directInputInvalid) {
    return;
  }

  setDirectInput(directInputFieldValue).catch(() => {});
  setEditing(false);
};
```

**Step 2:** Run the answer keys:
`yarn test src/answer-key/MPDX-10392` (all pass) and
`yarn test src/components/HrTools/GoalCalculator/HouseholdExpenses` (still
pass).

**Step 3:** `yarn lint:ts` and `yarn eslint` on the changed file.

Nothing else changes: no new error text, no change to the Save button.
