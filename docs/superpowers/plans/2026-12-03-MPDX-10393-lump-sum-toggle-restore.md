# MPDX-10393 Lump Sum Toggle Restore Implementation Plan

**Goal:** Switching a Goal Calculator budget category back to Lump Sum restores
the latest saved lump sum (0 included), checks it against `directInputSchema`,
falls back to the line item total when it fails, and saves nothing (showing the
schema's message once) when that fails too.

**Architecture:** All changes are in `GoalCalculatorGrid.tsx`. Keep the last
saved lump sum as a number in local state, synced from `category.directInput`
whenever that is a number. The toggle picks the first candidate that passes
`directInputSchema` and saves it, or stores the schema's message in local state
to render under the card.

**Tech Stack:** React, MUI v7, Apollo, Yup, Jest + Testing Library.

Spec: `docs/superpowers/specs/2026-12-03-MPDX-10393-lump-sum-toggle-restore-design.md`
Answer keys: `src/answer-key/MPDX-10393/` (commit c937b657f)

Builders write app code only. They never write or edit a test, and touch
nothing in `src/answer-key/MPDX-10393/`. The checker writes the unit tests
after the build.

---

### Task 1: Remember the latest saved lump sum

**Files:**

- Modify: `src/components/HrTools/GoalCalculator/SharedComponents/GoalCalculatorGrid/GoalCalculatorGrid.tsx`
  (`lumpSumValue` state, about lines 125-127)

**Step 1:** Change `lumpSumValue` to a `number | null` that starts from
`category.directInput`.

**Step 2:** Add an effect that sets it to `category.directInput` whenever that
is a number. Switching to Line Item saves `null`, so a `null` must not
overwrite the remembered amount. Typed amounts that fail the Total field's
check never save, so they never reach `category.directInput` and are never
remembered.

### Task 2: Validate and save in `handleDirectInputToggle`

**Files:**

- Modify: the same file, `handleDirectInputToggle` (about lines 205-229)

**Step 1:** When enabling Lump Sum, build the candidates in order: the
remembered lump sum (when it is a number, 0 included), then `totalAmount`.
Save the first one that passes `directInputSchema` (`{ amount: candidate }`,
synchronous validation). Keep the `.catch(() => {})` and its comment.

**Step 2:** When no candidate passes, save nothing and keep the message from
the last candidate's validation error in a new piece of state (for example
`toggleError: string | null`).

**Step 3:** Clear that state at the start of every toggle click (both
buttons), next to the existing `setCellErrors({})`.

**Step 4:** Drop the `setLumpSumValue(totalAmount.toString())` line; the
remembered amount now only comes from saved values.

### Task 3: Show the message once

**Files:**

- Modify: the same file, the `FormHelperText` messages under the card (about
  lines 663-677)

**Step 1:** Render `toggleError` as an error `FormHelperText` in the same place
and style as the other messages.

**Step 2:** Don't render it when the existing line item "Total must be less
than ..." message is already showing with the same text, so it appears once.

### Task 4: Verify

`yarn test src/answer-key/MPDX-10393 src/components/HrTools/GoalCalculator/SharedComponents`,
`yarn eslint` on the changed file, and `yarn lint:ts`. If an existing test in
`GoalCalculatorGrid.test.tsx` fails, report it; don't edit it.
