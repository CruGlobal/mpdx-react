# MPDX-10466: Goal Calculator line items say "New Expense" and open with one click

Ticket: [MPDX-10466](https://jira.cru.org/browse/MPDX-10466)

## Why

On the Goal Calculator's Ministry Expenses and Household Expenses steps, Add
Line Item makes a row named "New Income" with $0. Every new row has to be
renamed, and its name is wrong for an expense. Changing a name or an amount
also takes a double-click: one click only highlights the box. People click the
same box over and over, and Datadog counts that as frustration (monitor
312883915 fired on 12/9; over 30 days, 23 rage clicks on "$0" in 13 sessions).
No errors or failed saves are involved. This is an ease-of-use fix.

## What changes for people who use MPDX

- Add Line Item on an expense table makes a row named "New Expense". The new
  row's name box opens for typing on its own, with "New Expense" selected, so
  typing replaces it.
- One click (or one tap on a phone) on a name or amount box that can be
  changed opens it for typing, with what is in it selected. Today that takes a
  double-click.
- Everything that can't be changed today still can't: the Total row, the names
  of the rows MPDX fills in for you, and every box on a goal that is read only.

## In scope

1. The name given to a new line item on the Goal Calculator's expense tables:
   every table on the Ministry Expenses and Household Expenses steps, and the
   Special Needs Goal table on the Settings step.
2. The Outside Income table on the Settings step keeps "New Income", since its
   rows are income.
3. Opening a name or amount box for typing with one click or tap, in every
   Goal Calculator line item table (the expense steps and the Settings step).
4. Opening the new row's name box for typing right after Add Line Item, in the
   same tables.

## Out of scope

- The Hours Per Week and Reimbursable Expenses tables in the PDS Goal
  Calculator. They share some of the table's look, but they keep the
  double-click they have today.
- The "Expense Name" column title, which the Outside Income table also shows.
- The word "Total" on the total row, and anything about Lump Sum mode.
- Rows that already exist keep their names; nothing renames saved rows.
- How the tables look on phones. The phone layout from the earlier phone fix
  stays as it is.

## Acceptance criteria

1. On an expense table (for example Ministry Expenses), clicking Add Line Item
   adds a row named "New Expense" with $0.
2. On the Settings step's Outside Income table, clicking Add Line Item adds a
   row named "New Income" with $0.
3. On the Settings step's Special Needs Goal table, clicking Add Line Item adds
   a row named "New Expense" with $0.
4. After Add Line Item, once the new row is saved, its name box is open for
   typing with no extra click. Typing "Conference costs" and pressing Enter
   saves the row as "Conference costs".
5. One click on the name box of a row you added opens it for typing.
   Typing "Books" and pressing Enter saves "Books".
6. One click on an amount box opens it for typing. Typing 150 and pressing
   Enter saves $150, and the Total shows the new sum.
7. One click on the Total row's name or amount does not open anything for
   typing.
8. One click on the name of a row MPDX filled in (one with no Delete button)
   does not open it for typing. Its amount still opens with one click.
9. On a read-only goal, one click on any name or amount opens nothing for
   typing and saves nothing.
10. Pressing Escape while typing in a box closes it and puts back what was
    there before. Nothing is saved.
11. Pressing Tab while typing in a box saves what was typed and moves to the
    next box, as it does today.
12. With a box selected but not open, pressing Enter opens it for typing, as
    it does today.
13. Clicking the Delete button on a row still deletes it, and does not open a
    box for typing.
14. On a phone-width screen, one tap on an amount opens it for typing, and the
    table keeps the phone layout (name, amount and Delete on one line, with
    the larger Delete button).
15. When a box opens for typing, with one click, with Enter, or after Add Line
    Item, what is in it is selected, so typing replaces it. This holds for
    names and for amounts.

Risky: no

## Questions for the BA

None.

## Decided by the build pane (overrule any of these)

- Outside Income keeps "New Income". Every other Goal Calculator table,
  including Special Needs Goal, uses "New Expense".
- The Settings step's Outside Income and Special Needs Goal tables are the
  same table as the expense steps, so they get one-click editing and the new
  row opening too. Leaving them out would take extra code to make the same
  table act two ways.
- One-click editing stays in the Goal Calculator. The PDS Goal Calculator's
  tables share the base table but are not in the ticket, so they keep the
  double-click.
- The new row's name opens for typing after the save comes back, not on the
  placeholder row that shows first. Until the save comes back, the row has a
  temporary ID, and typing into it would be lost or sent with the wrong ID. In
  practice the wait is a fraction of a second.
- If you have already opened another box before the new row's save comes
  back, the new row does not take the cursor away from you.
- No mockup: nothing about the layout changes, only what a click does.

## Design notes

Files:

- `src/components/HrTools/GoalCalculator/SharedComponents/GoalCalculatorGrid/GoalCalculatorGrid.tsx`
- `src/components/HrTools/GoalCalculator/SharedComponents/GoalCalculatorGrid/BaseGrid.tsx`
  (only if the select-on-edit fix below lives there; see "Text selection")
- New test file next to them, for example `GoalCalculatorGridEditing.test.tsx`.
  `GoalCalculatorGrid.test.tsx` is already 704 lines, past the 300-line
  CodeScene limit, so it must not grow. Update its existing
  `'adds a new row when Add button is clicked'` expectation
  (`label: 'New Income'`, line ~186) to `'New Expense'`, since that test uses
  ministry category index 0, which is an expense category.

Default label (`addExpense`, ~line 284): use
`category.category === PrimaryBudgetCategoryEnum.OutsideIncome ? t('New Income') : t('New Expense')`,
in both the mutation `attributes.label` and the `optimisticResponse` label.
`New Expense` is a new string: add it with `t()`; `yarn extract` adds it to
`public/locales/en/translation.json` (do not hand-edit other locales).
`showLumpSum` (~line 108) already special-cases `OutsideIncome` the same way.
`GoalCalculatorTestWrapper` puts Outside Income and Special Needs Goal in
`specialFamily.primaryBudgetCategories` (used by `SettingsStep`), and
ministry categories in `ministryFamily`.

Single-click editing: use MUI X DataGrid v8's documented "single click
editing" recipe in `GoalCalculatorGrid`: a controlled `cellModesModel` with
`onCellModesModelChange`, and an `onCellClick` that sets the clicked cell to
`GridCellModes.Edit` (and other open cells to `View`) only when
`params.isEditable` is true and the cell is in view mode. Alternatively,
`useGridApiRef` plus `apiRef.current.startCellEditMode({ id, field })` from
`onCellClick`. Either way:

- Do not change `BaseGrid`'s default click behavior, since
  `PdsGoalCalculator/Setup/HoursPerWeekGrid` and
  `PdsGoalCalculator/ReimbursableExpenses/ReimbursableExpensesGrid` use it.
  If the behavior is built in `BaseGrid`, it must be an opt-in prop that only
  `GoalCalculatorGrid` passes.
- `isCellEditable` (~line 634) already blocks the total row, non-deletable
  labels and read-only goals; rely on `params.isEditable` so those rules stay
  the only source of truth.
- Clicks on the actions column (Delete) must not start edit; it has no
  `editable` flag, so `params.isEditable` is false there.
- Keep Enter / Tab / Escape behavior. With a controlled `cellModesModel`,
  `onCellModesModelChange` must pass the grid's own changes through, or the
  keyboard stops working.

New row opens for editing: in `addExpense`, after the create mutation
resolves with the server's row (`data.createSubBudgetCategory.subBudgetCategory.id`),
store that real id as a pending id in state. Then, in an effect that runs when
`gridData` changes, start edit mode on `{ id: <pending id>, field: 'label' }`
once `gridData` contains that id, and clear the pending id. Do not call
`startCellEditMode` (or set `cellModesModel`) straight from the mutation's
resolve: at that point the cache is updated but the grid has not re-rendered,
so MUI's `getCellParams` throws `MissingRowIdError` ("No row with id",
`useGridParamsApi.js`). Do not start edit on
the optimistic `temp-<timestamp>` row: the row id changes when the server
responds, which drops the edit state, and `processRowUpdate` would send
`updateSubBudgetCategory` with the temp id. Also make `isCellEditable` return
false for ids starting with `temp-` (same rule as `HoursPerWeekGrid`), so a
click on the placeholder row can't open it either. Skip opening the new row
if another cell is already in edit mode when the mutation resolves (AC
"Decided" list). `trackMutation` returns the mutation promise; chain on it
before the existing `.catch(() => {})`.

Text selection: `BaseGrid`'s `selectAllOnEditStart` finds the input with
`event.target.querySelector('input')` and always flips the input's type to
`text`, selects, then sets it to `number`. Two problems once editing starts on
a click or programmatically:

- On a click, `event.target` can be the inner `<span>` from `renderLabelCell`,
  which is gone once the edit input mounts, so nothing is selected.
- On a name cell (a text input), setting `type = 'number'` would run the
  browser's number sanitizing on "New Expense" and blank it.
  `HoursPerWeekGrid` overrides `onCellEditStart` and skips `label` for this
  reason.

Find the input from the cell instead (for example
`apiRef.current.getCellElement(id, field)?.querySelector('input')` inside the
`requestAnimationFrame`, or `document.activeElement` when it is an input in
that cell), and only flip the type for `type === 'number'` inputs; text inputs
just call `input.select()`. `startCellEditMode` and `cellModesModel` changes
may not fire `onCellEditStart` with an event, so the selection for the
one-click and new-row paths may need to run from `onCellClick` / the
`addExpense` resolve path, or from the edit input's own focus. A change in
`BaseGrid` must keep `HoursPerWeekGrid`'s override working (it passes its own
`onCellEditStart`, which replaces the default). Checked in MUI 8.9.2:
`startCellEditMode` and `cellModesModel` changes never fire `onCellEditStart`,
so the one-click and new-row paths need their own selection call.

Phone layout (#2288, commit 4520a81d6): keep `isPhone` column widths,
`rowHeight: 48`, the actions-cell `sx`, and the label line clamp as they are.

Test inputs (new test file, `GoalCalculatorTestWrapper` + the existing
`TestComponent` pattern; jsdom, `userEvent.click`, not `dblClick`). With 15
criteria the new file may itself pass 300 lines; split it (for example
default names and new row in one file, click and keyboard editing in another).
jsdom notes, checked: `selectionStart` on a number input is always `null`
(browsers too), and user-event 13 ignores select-all on number inputs, so
typing into "1000" gives "10005" unless the input is cleared first.

- AC1: ministry category index 0, click "Add Line Item", expect
  `CreateSubBudgetCategory` with `label: 'New Expense', amount: 0`.
- AC2/AC3: the existing `TestComponent` only reads `ministryFamily`, so the
  new test needs a component that reads
  `specialFamily.primaryBudgetCategories` (index 0 Outside Income: expect
  `'New Income'`; index 1 Special Needs Goal: expect `'New Expense'`). Both
  have `directInput` set in the wrapper (1000 and 0, Lump Sum), so switch to
  Line Item first or override the mock's `directInput: null`.
- AC4: after Add Line Item and the mutation resolving, a textbox is in the
  document with value "New Expense"; type `{selectall}Conference costs{enter}`
  (or rely on the selection) and expect `UpdateSubBudgetCategory` with
  `label: 'Conference costs'` and the server id, not a `temp-` id.
- AC5: add a row, wait for it, single-click its name cell, type `Books{enter}`,
  expect `UpdateSubBudgetCategory` `label: 'Books'`.
- AC6: `primaryBudgetCategoryIndex={2}` (Internet & Mobile: `sub-1` $60,
  `sub-2` $40). Single-click `sub-1`'s amount cell, clear it, type
  `150{enter}`, expect `UpdateSubBudgetCategory` with `amount: 150` and the
  Total cell to show $190.
- AC7: single-click the total row's label and amount cells; no textbox appears.
- AC8: `primaryBudgetCategoryIndex={2}`. Single-click `sub-1`'s label (has
  `category`, so `canDelete` false); no textbox. Single-click its amount; a
  spinbutton/textbox appears.
- AC9: read-only goal (existing `'read-only goal'` setup in
  `GoalCalculatorGrid.test.tsx`), single-click name and amount; no textbox, no
  mutation.
- AC10: single-click an amount, type `999{escape}`; no
  `UpdateSubBudgetCategory`, cell shows the old value.
- AC11: single-click an amount, clear it (`userEvent.clear`), type `5{tab}`;
  `UpdateSubBudgetCategory` called with 5, and focus moves to the next cell.
- AC12: focus a cell (click once, then Escape to close it, or arrow keys) and
  press Enter; the editor opens.
- AC13: click Delete on an added row; `DeleteSubBudgetCategory` called, no
  textbox opened.
- AC14: `matchMediaMock` phone width (existing `'on phones'` setup); one click
  on an amount opens the editor and the existing phone column/row-height
  checks still pass.
- AC15: names (text inputs): after a one-click open of a name cell, and for
  the new row's name after Add Line Item, `input.selectionStart === 0` and
  `selectionEnd === input.value.length`. Amounts (number inputs, where
  `selectionStart` is always `null`): spy on
  `HTMLInputElement.prototype.setSelectionRange` and expect it called with
  `(0, input.value.length)` after a one-click open and after Enter. Selection
  runs in a `requestAnimationFrame`, so wait for it.
