import { waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { newRowId, renderGrid } from './renderGrid';

describe('MPDX-10466 Add Line Item', () => {
  // AC1
  it('names a new row on an expense table "New Expense" with $0', async () => {
    const onCall = jest.fn();
    const { findByRole } = renderGrid({ onCall });

    userEvent.click(await findByRole('button', { name: 'Add Line Item' }));

    await waitFor(() =>
      expect(onCall).toHaveGraphqlOperation('CreateSubBudgetCategory', {
        input: {
          accountListId: 'account-list-1',
          attributes: {
            primaryBudgetCategoryId: 'category-ministry',
            label: 'New Expense',
            amount: 0,
          },
        },
      }),
    );
  });

  // AC2
  it('names a new row on the Outside Income table "New Income" with $0', async () => {
    const onCall = jest.fn();
    const { findByRole } = renderGrid({
      family: 'specialFamily',
      index: 0,
      newRowLabel: 'New Income',
      onCall,
    });

    userEvent.click(await findByRole('button', { name: 'Add Line Item' }));

    await waitFor(() =>
      expect(onCall).toHaveGraphqlOperation('CreateSubBudgetCategory', {
        input: {
          accountListId: 'account-list-1',
          attributes: {
            primaryBudgetCategoryId: 'category-special',
            label: 'New Income',
            amount: 0,
          },
        },
      }),
    );
  });

  // AC3
  it('names a new row on the Special Needs Goal table "New Expense" with $0', async () => {
    const onCall = jest.fn();
    const { findByRole } = renderGrid({
      family: 'specialFamily',
      index: 1,
      onCall,
    });

    userEvent.click(await findByRole('button', { name: 'Add Line Item' }));

    await waitFor(() =>
      expect(onCall).toHaveGraphqlOperation('CreateSubBudgetCategory', {
        input: {
          accountListId: 'account-list-1',
          attributes: {
            primaryBudgetCategoryId: 'category-goal',
            label: 'New Expense',
            amount: 0,
          },
        },
      }),
    );
  });

  // AC4
  it("opens the saved row's name for typing with no extra click", async () => {
    const onCall = jest.fn();
    const { findByRole } = renderGrid({ onCall });

    userEvent.click(await findByRole('button', { name: 'Add Line Item' }));

    const input = await findByRole('textbox');
    expect(input).toHaveValue('New Expense');
    expect(input.closest('[role="row"]')).toHaveAttribute('data-id', newRowId);

    userEvent.type(input, '{selectall}Conference costs{enter}');

    await waitFor(() =>
      expect(onCall).toHaveGraphqlOperation('UpdateSubBudgetCategory', {
        input: {
          accountListId: 'account-list-1',
          attributes: {
            id: newRowId,
            label: 'Conference costs',
            amount: 0,
          },
        },
      }),
    );
  });

  // AC15, new row
  it("selects the new row's name so typing replaces it", async () => {
    const { findByRole } = renderGrid();

    userEvent.click(await findByRole('button', { name: 'Add Line Item' }));

    const input = (await findByRole('textbox')) as HTMLInputElement;
    await waitFor(() => {
      expect(input.selectionStart).toBe(0);
      expect(input.selectionEnd).toBe('New Expense'.length);
    });
  });
});
