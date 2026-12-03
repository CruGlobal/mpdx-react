# MPDX-10450 Benefits Plan Reset Retry Loop Implementation Plan

> **For Claude:** built through the repo's `/implement` workflow (builder agents write app code only; the checker writes unit tests).

**Goal:** A failed benefits plan reset on the Goal Calculator Information step is sent once and not retried on its own.

**Architecture:** `InformationCategoryPersonalForm` keeps a ref holding the reset it last started, keyed by family size and saved plan. The effect skips a reset whose key matches the ref, so the optimistic rollback after a failure can't start it again. A successful save clears the ref, so a later, different user change that makes the plan invalid again still resets it. The reset's rejection is caught with MPDX-10394's comment.

**Tech Stack:** React 18 hooks (`useRef`, `useEffect`), Apollo Client optimistic mutations, Jest + Testing Library.

Spec: `docs/superpowers/specs/2026-12-03-MPDX-10450-benefits-reset-no-retry-loop-design.md`
Answer keys: `src/answer-key/MPDX-10450/BenefitsPlanReset.test.tsx` (commit `0fe78cb09`)

---

### Task 1: Try each benefits plan reset once

**Files:**

- Modify: `src/components/HrTools/GoalCalculator/CalculatorSettings/Categories/InformationCategory/InformationCategoryForm/InformationCategoryPersonalForm.tsx` (imports line 1; the reset effect, lines 90-114)

**Step 1: Confirm the answer key is red**

Run: `yarn test src/answer-key/MPDX-10450`
Expected: the three failed-reset tests FAIL (the reset loops, each failure an unhandled rejection). The other three pass.

**Step 2: Add the ref**

Import `useRef` with the other React hooks, and next to `saveField`:

```tsx
// The benefits plan reset that is saving or has failed, so that a failed
// save's rollback doesn't start the same reset again in a loop
const attemptedReset = useRef<string | null>(null);
```

**Step 3: Guard the reset and catch it**

Inside the effect, replace the `if (!isPlanValid)` body:

```tsx
if (!isPlanValid) {
  const reset = `${familySize}:${benefitsPlan}`;
  if (attemptedReset.current === reset) {
    return;
  }
  attemptedReset.current = reset;

  // The global Apollo error link already shows and reports mutation errors.
  // Catch them here so RUM doesn't also log an unhandled rejection.
  saveField({ benefitsPlan: null })
    .then(() => {
      attemptedReset.current = null;
    })
    .catch(() => {});
}
```

Keep the comment text identical to MPDX-10394 (#2343) so the later merge with that PR is a trivial conflict. Don't change `useSaveField`, the effect's dependency list, or the early return for read-only / loading / unavailable constants.

**Step 4: Run the answer keys and the nearby tests**

Run: `yarn test src/answer-key/MPDX-10450 src/components/HrTools/GoalCalculator/CalculatorSettings/Categories/InformationCategory`
Expected: all PASS.

**Step 5: Lint and typecheck**

Run: `yarn eslint <changed file> && yarn tsc --noEmit`
Expected: clean.

**Step 6: Commit**

```bash
git add src/components/HrTools/GoalCalculator/CalculatorSettings/Categories/InformationCategory/InformationCategoryForm/InformationCategoryPersonalForm.tsx
git commit -m "Try a failed benefits plan reset only once"
```

### Task 2 (checker): unit tests

Checker adds a test next to the component (e.g. in `InformationCategory.test.tsx` or a new focused test file) for what the answer keys don't cover:

- after a failed reset, changing to a family size where the plan still doesn't fit sends one more reset (new key);
- the constants loading/unavailable guard still blocks the reset (AC5), if not already covered.
