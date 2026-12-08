# Solid Monthly Support Without the Missed-Months Rule Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every financial partner counts at their 12-month average gift, capped at their commitment, on the 14 Month Report CSV's Solid Monthly Support row. No partner drops to $0 for missed months.

**Architecture:** One file changes: `src/components/Reports/FourteenMonthReports/monthlyEquivalents.ts`. Delete `MAX_MISSED_MONTHS`, `getExtraMonths` and `missedTooManyMonths`, and the call to it in `getContactSolidMonthlySupport`. Everything else in the file stays.

**Tech Stack:** TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-02-MPDX-10439-solid-support-no-missed-months-design.md`

## Global Constraints

- The average is still over `max(12, pledgeFrequency)` full months, skipping the current month, and still capped at the converted commitment, rounded like today.
- A partner whose commitment currency has no rate still counts $0 and is still reported in `unconvertedPartners`. With the missed-months check gone, that now happens for every such partner (spec AC8).
- mpdx_api's `AccountList::SolidMonthlySupport` mirrors this file. Its change is a separate PR; do not touch anything outside this repo.
- Named exports only. Builders do not write or edit any test, and nothing in `src/answer-key/`.

## Review Focus

- No leftover reference to missed months or month-end slips in comments.
- `getContactSolidMonthlySupport` still checks `commitment === null || inHand === null` before the currency rate, and still returns `unconverted: true` only for a financial partner with a commitment.
- The parity fixture (spec AC9) totals $325 here and in the mpdx_api spec.

---

### Task 1: Remove the missed-months rule

**Files:**

- Modify: `src/components/Reports/FourteenMonthReports/monthlyEquivalents.ts`
- Tests: answer keys in `src/answer-key/MPDX-10439/` (exist). The checker updates `monthlyEquivalents.test.ts` and `calculateSolidMonthlySupport.test.ts`, deletes `monthlyEquivalentsSlips.test.ts` (it only tests the slip rule), and adds unit tests.

- [ ] **Step 1: Run the answer keys and see them fail**

Run: `yarn test src/answer-key/MPDX-10439`
Expected: 9 failed, 5 passed.

- [ ] **Step 2: Delete the rule**

Remove `MAX_MISSED_MONTHS`, `getExtraMonths`, `missedTooManyMonths` and their comments. In `getContactSolidMonthlySupport`, remove the `if (missedTooManyMonths(...)) return notCounted;` line. The rest of the function is unchanged:

```ts
const rate = getCommitmentRate(contact, currency, reportRate);
if (rate === null) {
  return { amount: 0, unconverted: true };
}
return {
  amount: Math.min(Math.round(commitment * rate), inHand.amount),
  unconverted: false,
};
```

- [ ] **Step 3: Run the answer keys**

Run: `yarn test src/answer-key/MPDX-10439`
Expected: 14 passed.

- [ ] **Step 4: Lint and typecheck**

Run: `yarn eslint src/components/Reports/FourteenMonthReports && yarn lint:ts`
Expected: no errors.

- [ ] **Step 5: Commit**

`git commit -m "MPDX-10439 Drop the missed-months rule from Solid Monthly Support"`
