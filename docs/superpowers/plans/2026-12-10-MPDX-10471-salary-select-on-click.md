# MPDX-10471 Select the requested salary on one click: plan

Spec: `docs/superpowers/specs/2026-12-10-MPDX-10471-salary-select-on-click-design.md`
Answer keys: `src/answer-key/MPDX-10471/` (commit a38f09d41)

**Goal:** the first click or tap into either requested salary box on the
Salary Calculation step selects its whole amount. Nothing else changes.

**Approach:** a small hook next to the card returns `onMouseDown` and
`onClick` handlers for the MUI `TextField` root. The shared
`AutosaveTextField` is not changed; the two fields get the handlers as props.

## Task 1: `useSelectOnClick` hook

File: `src/components/HrTools/SalaryCalculator/SalaryCalculation/RequestedSalaryCard/useSelectOnClick.ts`

- Keep a ref, `focusedByClick`.
- `onMouseDown(event)`: find the `input` inside `event.currentTarget`; set
  the ref to true when that input is not `document.activeElement`, else false.
- `onClick(event)`: if the ref is true, set it to false, find the input, and
  when `selectionStart === selectionEnd` call `input.select()`.
- Return `{ onMouseDown, onClick }`. Named export, matching the folder's
  style. A one-line comment says why `click` (after the browser places the
  caret on mouseup) and not `focus`.

## Task 2: use it in `RequestedSalaryCard`

File: `RequestedSalaryCard.tsx`, the "Requested Salary" row.

- Call the hook once and spread its handlers onto both `AutosaveTextField`s
  (`salary` and `spouseSalary`). One ref shared by both is fine: a mousedown
  on either box resets it.

## Checks

- `yarn test src/answer-key/MPDX-10471` all pass.
- `yarn test RequestedSalaryCard` (existing tests) still pass.
- `yarn lint:ts`, `yarn eslint` on changed files, and the CodeScene precheck.

## Out of scope

No change to `AutosaveTextField`, `useAutoSave`, or any other field.
