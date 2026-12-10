# MPDX-10466 Goal Calculator grid editing Implementation Plan

> **For Claude:** builders follow this plan task by task. Builders never write
> or edit tests, and never touch `src/answer-key/`. The checker writes unit
> tests afterward.

**Goal:** New Goal Calculator line items are named "New Expense" (Outside
Income keeps "New Income"), one click opens an editable cell with its text
selected, and the new row's name opens for typing once its save comes back.

**Architecture:** A small hook next to the grid owns the editing behavior
(the grid's `apiRef`, a click handler that starts edit mode on editable cells,
and a "open this row's name once it shows up" request). `BaseGrid` gets one
shared helper that selects the text of the focused edit input, used by its
default `onCellEditStart` and by the hook. `GoalCalculatorGrid` wires the hook
in and picks the default label by category.

**Tech Stack:** React 18, MUI X DataGrid v8 (`useGridApiRef`,
`startCellEditMode`, `GridCellModes`), Apollo, react-i18next.

**Spec:** `docs/superpowers/specs/2026-12-09-MPDX-10466-goal-calculator-grid-editing-design.md`

**Answer keys (must pass, never edit):** `src/answer-key/MPDX-10466/`
(`newRow.test.tsx`, `clickToEdit.test.tsx`, helper `renderGrid.tsx`).
Run: `yarn jest src/answer-key/MPDX-10466`

Folder used below: `GRID=src/components/HrTools/GoalCalculator/SharedComponents/GoalCalculatorGrid`

---

### Task 1: Select the edit input's text from the focused input (BaseGrid)

Today `selectAllOnEditStart` finds the input with
`event.target.querySelector('input')`. On a click the target can be the label
cell's inner `<span>`, which is gone once the input mounts, so nothing is
selected. It also always sets `type = 'number'` afterward, which blanks a text
input (a name). `startCellEditMode` never fires `onCellEditStart`, so the
one-click path needs to call the same helper itself.

**Files:**

- Modify: `$GRID/BaseGrid.tsx:54-77` (the `selectAllOnEditStart` block)

**Step 1: Replace `selectAllOnEditStart` with an exported helper plus the default handler**

```tsx
/**
 * Select all of the text in the cell editor that has focus, so typing replaces
 * it. Browsers reject setSelectionRange on input type="number", so number
 * inputs are flipped to type="text" while selecting. The requestAnimationFrame
 * waits for MUI to mount and focus the edit input, which happens after edit
 * mode starts.
 */
export const selectEditInput = (): void => {
  requestAnimationFrame(() => {
    const input = document.activeElement;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }
    if (input.type !== 'number') {
      input.select();
      return;
    }
    input.type = 'text';
    input.setSelectionRange(0, input.value.length);
    input.type = 'number';
  });
};

const selectAllOnEditStart: DataGridProps['onCellEditStart'] = () => {
  selectEditInput();
};
```

Keep `onCellEditStart={selectAllOnEditStart}` in `BaseGrid` as it is. Leave
`HoursPerWeekGrid`'s own `onCellEditStart` override alone (it replaces the
default).

**Step 2: Type check and run the nearby tests**

Run: `yarn tsc --noEmit -p . && yarn jest $GRID src/components/HrTools/PdsGoalCalculator`
Expected: PASS (no behavior those tests check changes).

**Step 3: Commit**

```bash
git add $GRID/BaseGrid.tsx
git commit -m "MPDX-10466 Select the focused cell editor's text"
```

---

### Task 2: Hook for one-click editing and opening a new row

**Files:**

- Create: `$GRID/useCellEditing.ts`

**Step 1: Write the hook**

```ts
import { useCallback, useEffect, useState } from 'react';
import {
  GridCellModes,
  GridEventListener,
  useGridApiRef,
} from '@mui/x-data-grid';
import { selectEditInput } from './BaseGrid';

/**
 * One click opens an editable cell for typing (the grid's default needs a
 * double-click), and `openRowLabel` opens a row's name once the row is in the
 * grid. Pass the ids of the rows the grid currently shows.
 */
export const useCellEditing = (rowIds: string[]) => {
  const apiRef = useGridApiRef();
  const [rowToOpen, setRowToOpen] = useState<string | null>(null);

  const onCellClick = useCallback<GridEventListener<'cellClick'>>(
    (params) => {
      if (!params.isEditable || params.cellMode === GridCellModes.Edit) {
        return;
      }
      apiRef.current?.startCellEditMode({ id: params.id, field: params.field });
      selectEditInput();
    },
    [apiRef],
  );

  // Starting edit mode on a row the grid hasn't rendered yet throws, so wait
  // until the row is in the grid's rows
  const rowIsShown = rowToOpen !== null && rowIds.includes(rowToOpen);
  useEffect(() => {
    if (!rowIsShown || rowToOpen === null) {
      return;
    }
    setRowToOpen(null);
    // Don't take the cursor from a box the user has already opened
    if (document.activeElement instanceof HTMLInputElement) {
      return;
    }
    apiRef.current?.startCellEditMode({ id: rowToOpen, field: 'label' });
    selectEditInput();
  }, [rowIsShown, rowToOpen, apiRef]);

  return { apiRef, onCellClick, openRowLabel: setRowToOpen };
};
```

Notes for the builder:

- `GridEventListener<'cellClick'>` gives `(params, event, details)`; only
  `params` is needed. If the type name differs in v8, use
  `DataGridProps['onCellClick']`.
- `params.isEditable` already reflects the grid's `isCellEditable` (Total row,
  MPDX-filled names, read-only goals, temp rows), so the hook adds no rules of
  its own.
- The actions column has no `editable` flag, so clicks on Delete are ignored.

**Step 2: Type check**

Run: `yarn tsc --noEmit -p .`
Expected: no errors.

**Step 3: Commit**

```bash
git add $GRID/useCellEditing.ts
git commit -m "MPDX-10466 Hook for one-click cell editing"
```

---

### Task 3: Wire it into GoalCalculatorGrid

**Files:**

- Modify: `$GRID/GoalCalculatorGrid.tsx` (around `addExpense` ~284-334,
  `isCellEditable` ~634-647, the `<BaseGrid>` props ~625-648)

**Step 1: Default label by category**

Next to `showLumpSum` (~line 108):

```tsx
// Outside Income rows are income; every other table lists expenses
const newRowLabel =
  categoryType === PrimaryBudgetCategoryEnum.OutsideIncome
    ? t('New Income')
    : t('New Expense');
```

In `addExpense`, use `label: newRowLabel` in both `attributes` and the
`optimisticResponse`.

**Step 2: Use the hook**

After `gridData` is defined:

```tsx
const { apiRef, onCellClick, openRowLabel } = useCellEditing(
  gridData.map((row) => row.id),
);
```

In `addExpense`, open the saved row's name once the server returns its id
(not the `temp-` row, whose id changes when the save comes back):

```tsx
trackMutation(() => createSubBudgetCategory({ ... unchanged ... }))
  .then((result) => {
    const newId = result?.data?.createSubBudgetCategory?.subBudgetCategory.id;
    if (newId) {
      openRowLabel(newId);
    }
  })
  .catch(() => {});
```

**Step 3: Block editing the placeholder row**

In the grid's `isCellEditable`, after the total-row check:

```tsx
// The placeholder row's id changes when its save comes back, so an edit
// started on it would be lost or saved under the wrong id
if (String(params.id).startsWith('temp-')) {
  return false;
}
```

**Step 4: Pass the props to BaseGrid**

```tsx
<BaseGrid
  apiRef={apiRef}
  onCellClick={onCellClick}
  ...existing props unchanged (rows, columns, phone props, processRowUpdate, isCellEditable)
/>
```

Keep every `isPhone` value (column widths, `rowHeight: 48`, actions `sx`,
label line clamp) exactly as is.

**Step 5: Add the new string**

Run: `yarn extract`
Expected: `public/locales/en/translation.json` gains `"New Expense"`. Do not
hand-edit other locales.

**Step 6: Run the answer keys and nearby tests**

Run: `yarn jest src/answer-key/MPDX-10466 $GRID`
Expected: all answer keys pass. In `$GRID/GoalCalculatorGrid.test.tsx`, the
test `'adds a new row when Add button is clicked'` expects `'New Income'` for
ministry index 0 and will now fail. Builders don't edit tests: report it to the
session, which sends it to the checker (the spec changed that behavior).

**Step 7: Lint, type check, CodeScene precheck**

Run: `yarn eslint --fix $GRID && yarn lint:ts && yarn node ~/.claude/skills/mpdx-code-change/codescene-precheck.js`
Expected: clean. If the precheck flags `GoalCalculatorGrid` for function
length or complexity, move logic into `useCellEditing` rather than suppress.

**Step 8: Commit**

```bash
git add $GRID/GoalCalculatorGrid.tsx public/locales/en/translation.json
git commit -m "MPDX-10466 New Expense default and one-click editing"
```

---

### Out of the plan (spec says no)

- PDS Goal Calculator grids keep double-click (they don't pass `onCellClick`).
  They do share Task 1's selection fix through `BaseGrid`'s default
  `onCellEditStart` (Reimbursable Expenses' name no longer blanks on Enter);
  note it in the PR.
- The "Expense Name" header, the "Total" label, Lump Sum mode, phone layout.

### After the build (session, not builders)

- Checker writes unit tests for `useCellEditing`, `selectEditInput` and the
  label choice, updates the `'New Income'` expectation in
  `GoalCalculatorGrid.test.tsx`, and reviews.
- New tests go in new files; `GoalCalculatorGrid.test.tsx` is 704 lines and
  must not grow.
