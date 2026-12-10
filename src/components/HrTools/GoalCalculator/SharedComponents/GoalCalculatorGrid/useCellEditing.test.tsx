import React, { useState } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { GridColDef } from '@mui/x-data-grid';
import { act, render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import theme from 'src/theme';
import { BaseGrid } from './BaseGrid';
import { useCellEditing } from './useCellEditing';

interface Row {
  id: string;
  label: string;
  amount: number;
}

const columns: GridColDef<Row>[] = [
  { field: 'label', editable: true },
  { field: 'amount', editable: true, type: 'number' },
];

const startingRows: Row[] = [
  { id: 'rent', label: 'Rent', amount: 500 },
  { id: 'locked', label: 'Locked', amount: 20 },
];

// A grid that uses the hook. "Open new row" asks for the new row's name to open
// before the row exists, and "Add new row" adds it, like a save coming back.
const TestComponent: React.FC = () => {
  const [rows, setRows] = useState(startingRows);
  const { apiRef, onCellClick, openRowLabel } = useCellEditing(
    rows.map((row) => row.id),
  );

  return (
    <ThemeProvider theme={theme}>
      <button onClick={() => openRowLabel('new-row')}>Open new row</button>
      <button
        onClick={() =>
          setRows((rows) => [
            ...rows,
            { id: 'new-row', label: 'New Expense', amount: 0 },
          ])
        }
      >
        Add new row
      </button>
      <BaseGrid
        apiRef={apiRef}
        onCellClick={onCellClick}
        rows={rows}
        columns={columns}
        // The locked row's name can't be changed
        isCellEditable={(params) =>
          !(params.id === 'locked' && params.field === 'label')
        }
      />
    </ThemeProvider>
  );
};

const getCell = (row: HTMLElement, field: string): HTMLElement => {
  const cell = row.querySelector<HTMLElement>(`[data-field="${field}"]`);
  if (!cell) {
    throw new Error(`No ${field} cell in the row`);
  }
  return cell;
};

const editorIn = (cell: HTMLElement) =>
  within(cell).queryByRole('textbox') ?? within(cell).queryByRole('spinbutton');

describe('useCellEditing', () => {
  it('opens an editable cell with one click', async () => {
    const { findByRole } = render(<TestComponent />);
    const row = await findByRole('row', { name: /Rent/ });

    userEvent.click(getCell(row, 'label'));

    expect(await within(getCell(row, 'label')).findByRole('textbox')).toBe(
      document.activeElement,
    );
  });

  it('leaves a cell that cannot be edited closed', async () => {
    const { findByRole } = render(<TestComponent />);
    const row = await findByRole('row', { name: /Locked/ });

    userEvent.click(getCell(row, 'label'));
    expect(editorIn(getCell(row, 'label'))).not.toBeInTheDocument();

    // Control: the same row's amount can be edited
    userEvent.click(getCell(row, 'amount'));
    expect(
      await within(getCell(row, 'amount')).findByRole('spinbutton'),
    ).toBeInTheDocument();
  });

  it('keeps what was typed when the open box is clicked again', async () => {
    const { findByRole } = render(<TestComponent />);
    const row = await findByRole('row', { name: /Rent/ });

    userEvent.click(getCell(row, 'label'));
    const input = await within(getCell(row, 'label')).findByRole('textbox');
    userEvent.clear(input);
    userEvent.type(input, 'Housing');
    userEvent.click(input);

    expect(input).toHaveValue('Housing');
    expect(within(getCell(row, 'label')).getByRole('textbox')).toBe(input);
  });

  it('waits for a row to be in the grid before opening its name', async () => {
    const { findByRole, getByRole } = render(<TestComponent />);
    await findByRole('row', { name: /Rent/ });

    // Asking before the row exists must not throw or open anything
    userEvent.click(getByRole('button', { name: 'Open new row' }));
    expect(getByRole('grid')).toBeInTheDocument();

    userEvent.click(getByRole('button', { name: 'Add new row' }));

    const row = await findByRole('row', { name: /New Expense/ });
    const input = await within(getCell(row, 'label')).findByRole('textbox');
    expect(input).toHaveValue('New Expense');
    expect(document.activeElement).toBe(input);
  });

  // Opening two grid editors takes longer than the default timeout on CI runners
  it("doesn't open the new row's name when another box is open", async () => {
    const { findByRole, getByRole } = render(<TestComponent />);
    const rentRow = await findByRole('row', { name: /Rent/ });

    userEvent.click(getByRole('button', { name: 'Open new row' }));
    userEvent.click(getCell(rentRow, 'amount'));
    const amountInput = await within(getCell(rentRow, 'amount')).findByRole(
      'spinbutton',
    );

    // Adding the row from code leaves the focus in the open box
    act(() => getByRole('button', { name: 'Add new row' }).click());

    const newRow = await findByRole('row', { name: /New Expense/ });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(editorIn(getCell(newRow, 'label'))).not.toBeInTheDocument();
    await waitFor(() => expect(document.activeElement).toBe(amountInput));
  }, 15000);
});
