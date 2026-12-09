import React from 'react';
import { render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PdsGoalCalculatorTestWrapper } from 'src/components/HrTools/PdsGoalCalculator/PdsGoalCalculatorTestWrapper';
import { ReimbursableExpensesGrid } from 'src/components/HrTools/PdsGoalCalculator/ReimbursableExpenses/ReimbursableExpensesGrid';
import { getCell, newRowId, renderGrid } from './renderGrid';

const editorIn = (cell: HTMLElement) =>
  within(cell).queryByRole('textbox') ?? within(cell).queryByRole('spinbutton');

// Lets the grid and any pending animation frame finish
const settle = () => new Promise((resolve) => setTimeout(resolve, 100));

describe('MPDX-10466 approved decisions', () => {
  it("doesn't take the cursor from a box opened before the new row's save comes back", async () => {
    const { container, findByRole } = renderGrid();
    const row = await findByRole('row', { name: /Other Ministry/ });

    userEvent.click(await findByRole('button', { name: 'Add Line Item' }));
    // Open another box before the save comes back
    userEvent.click(getCell(row, 'amount'));
    const amountInput = await within(getCell(row, 'amount')).findByRole(
      'spinbutton',
    );

    await waitFor(() =>
      expect(
        container.querySelector(`[data-id="${newRowId}"]`),
      ).toBeInTheDocument(),
    );
    await settle();

    const newRow = container.querySelector<HTMLElement>(
      `[data-id="${newRowId}"]`,
    );
    expect(editorIn(getCell(newRow!, 'label'))).not.toBeInTheDocument();
    expect(document.activeElement).toBe(amountInput);
  });

  it('opens nothing when the placeholder row is clicked before its save comes back', async () => {
    const { container, findByRole } = renderGrid();

    userEvent.click(await findByRole('button', { name: 'Add Line Item' }));

    const placeholder =
      container.querySelector<HTMLElement>('[data-id^="temp-"]');
    expect(placeholder).toBeInTheDocument();
    userEvent.click(getCell(placeholder!, 'label'));
    expect(editorIn(getCell(placeholder!, 'label'))).not.toBeInTheDocument();
    userEvent.click(getCell(placeholder!, 'amount'));
    expect(editorIn(getCell(placeholder!, 'amount'))).not.toBeInTheDocument();
  });

  // AC12 and AC15 for a name
  it('keeps and selects a name opened with Enter', async () => {
    const { findByRole } = renderGrid();
    const row = await findByRole('row', { name: /Other Ministry/ });

    userEvent.click(within(getCell(row, 'label')).getByText('Other Ministry'));
    userEvent.keyboard('{escape}');
    await waitFor(() =>
      expect(editorIn(getCell(row, 'label'))).not.toBeInTheDocument(),
    );

    userEvent.keyboard('{enter}');

    const input = (await within(getCell(row, 'label')).findByRole(
      'textbox',
    )) as HTMLInputElement;
    await settle();
    expect(input).toHaveValue('Other Ministry');
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe('Other Ministry'.length);
  });

  it('leaves the PDS Goal Calculator tables on double-click', async () => {
    const { findByRole } = render(
      <PdsGoalCalculatorTestWrapper
        calculationMock={{ id: 'goal-1', ministryCellPhone: 25 }}
      >
        <ReimbursableExpensesGrid
          title="Test Section"
          fields={[
            {
              fieldName: 'ministryCellPhone',
              label: 'Ministry Cell Phone',
              max: 35,
            },
          ]}
          subtotalLabel="Test Subtotal"
          subtotalValue={0}
          subtotalTestId="test-subtotal"
        />
      </PdsGoalCalculatorTestWrapper>,
    );
    const row = await findByRole('row', { name: /Ministry Cell Phone/ });

    userEvent.click(getCell(row, 'amount'));
    await settle();
    expect(editorIn(getCell(row, 'amount'))).not.toBeInTheDocument();

    // Control: a double-click still opens it
    userEvent.dblClick(getCell(row, 'amount'));
    expect(
      await within(getCell(row, 'amount')).findByRole('spinbutton'),
    ).toBeInTheDocument();
  });
});
