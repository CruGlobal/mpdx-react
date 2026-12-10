# MPDX-10471: Select the Salary Calculator's requested salary on one click

Ticket: [MPDX-10471](https://jira.cru.org/browse/MPDX-10471)

## Why

People triple-click the "Requested salary" box on the Salary Calculator to
select the number so they can type over it. Datadog counts those as rage
clicks every week (3, 6, then 8 in the last three weeks), and on 12/10 they
tripped the frustration alert for that page. Nothing is broken. The box just
puts the cursor where you click instead of selecting the number.

## What changes for people who use MPDX

- On the Salary Calculation step, one click or tap into the "Requested salary"
  box selects the whole amount. Typing then replaces it: click, type 250, and
  the box says 250.
- The spouse's requested salary box, in the same row, works the same way.
- Tabbing into a box, and typing in a box you are already in, work as they do
  today.
- Saving works as it does today.

## In scope

1. The requested salary box on the Salary Calculation step.
2. The spouse requested salary box next to it (married staff only).

## Out of scope

- Every other box in the Salary Calculator and in other HR tools.
- When and how the amount saves.
- The Goal Calculator grid (MPDX-10466 covers it).

## Decided

- The spouse box gets the same behavior. It sits in the same row and holds
  the same kind of number, so one box selecting on click and the other not
  would feel broken.
- A click into a box you are already typing in moves the cursor, as today. Only
  the click that first puts you in the box selects the amount, so you can
  still click to fix one digit.
- If you press and drag across part of the number to select it as you enter
  the box, MPDX keeps what you dragged over instead of selecting everything.

## Acceptance criteria

1. With a requested salary of 50,000 saved, one click into the requested
   salary box selects the whole amount.
2. After that click, typing 250 leaves 250 in the box (not 50,000250, and not
   50 or 2050).
3. After that click, typing 60000 and leaving the box saves 60,000, as today.
4. For married staff, one click into the spouse requested salary box selects
   its whole amount, and typing 250 leaves 250.
5. Moving into the requested salary box with the Tab key leaves the box
   working as it does today: typing still enters the number.
6. A second click inside the box while you are already in it does not select
   the whole amount again; it just places the cursor.
7. If you press and drag across part of the amount as you enter the box, only
   the part you dragged over stays selected.

Risky: no

## Questions for the BA

None.

## Design notes

- File: `src/components/HrTools/SalaryCalculator/SalaryCalculation/RequestedSalaryCard/RequestedSalaryCard.tsx`,
  the two `AutosaveTextField`s in the "Requested Salary" row (`salary` and
  `spouseSalary`).
- `AutosaveTextField` (`src/components/HrTools/SalaryCalculator/Autosave/AutosaveTextField.tsx`)
  is shared by six Salary Calculator files. The repo has no select-on-focus
  prop or helper today (no `.select()` call in `src/` outside tests), so do not
  change `AutosaveTextField`. Add a small hook next to the card, for example
  `useSelectOnClick`, that returns `onMouseDown` and `onClick` handlers, and
  pass them to just these two fields. `AutosaveTextField` spreads extra props
  onto the MUI `TextField` root after `useAutoSave`'s props, and `useAutoSave`
  returns only `value`, `onChange`, `onBlur`, `error`, `helperText` and
  `disabled`, so the handlers do not collide.
- Approach: on `mousedown` on the field root, remember whether the field's
  `input` was not yet the active element. On `click`, if it was not, and the
  input has no range selected (`selectionStart === selectionEnd`), call
  `input.select()`, then clear the flag. Selecting in `click` runs after the
  browser has placed the caret on `mouseup`, so the selection sticks without
  `preventDefault`. Taps fire the same mouse events. Keyboard focus fires no
  `mousedown`, so Tab is unchanged.
- The Goal Calculator grid fix (mpdx-react #2354, not yet merged) hit "typing
  250 gives 50" because its grid started editing on the first key and then
  selected that key. Here the selection happens only on a click, before any
  key, so that bug can't occur, but acceptance criterion 2 tests it anyway.
- Test inputs: render the card in `SalaryCalculatorTestWrapper` inside
  `AutosaveForm`, as `RequestedSalaryCard.test.tsx` does, with
  `salaryRequestMock.salary` 50000 and `salaryRequestMock.spouseSalary` 60000
  with an HCM spouse (the boxes read the calculation, not the approved
  request). Use `userEvent.click` on the textbox named "Requested salary",
  then check `selectionStart === 0` and `selectionEnd === value.length`, then
  `userEvent.keyboard('250')` and expect value `250`. 250 is below the
  minimum, so it never saves; criterion 3 uses 60000 instead: click, type
  60000, blur, and expect the `UpdateSalaryCalculation` operation with
  `salary: 60000`. For Tab, use `userEvent.tab()` until the box has focus,
  type, and check the typed digits are in the value. For the second click:
  click, then `setSelectionRange(2, 2)` to stand in for the browser placing
  the caret, click again, and expect the selection to stay 2 to 2. For the
  drag: `fireEvent.mouseDown` on the box, `setSelectionRange(1, 3)`, then
  `fireEvent.click`, and expect 1 to 3.
- jsdom puts the caret at the end (5 to 5 for "50000") when the value is set,
  and a click leaves it there (user-event 13.5, jsdom 20, checked with a
  probe). So a test without the hook never sees a full selection.
- Existing select-all code: `GoalCalculatorGrid/BaseGrid.tsx` and
  `HoursPerWeekGrid.tsx` select a cell's value with `setSelectionRange`, but
  both are tied to the data grid's edit start, so they can't be reused here.
- Not testable in jsdom: `select()` on an iOS tap. It goes on the preview QA
  list.
