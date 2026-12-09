import { waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import matchMediaMock from '__tests__/util/matchMediaMock';
import { GridOptions, getCell, renderGrid } from './renderGrid';

const findRow = async (name: RegExp, options?: GridOptions) => {
  const result = renderGrid(options);
  const row = await result.findByRole('row', { name });
  return { ...result, row };
};

const getTotalRow = (container: HTMLElement): HTMLElement => {
  const row = container.querySelector<HTMLElement>('[data-id="total"]');
  if (!row) {
    throw new Error('No total row');
  }
  return row;
};

const editorIn = (cell: HTMLElement) =>
  within(cell).queryByRole('textbox') ?? within(cell).queryByRole('spinbutton');

describe('MPDX-10466 one click opens a box for typing', () => {
  const { matchMedia } = window;

  afterEach(() => {
    window.matchMedia = matchMedia;
    jest.restoreAllMocks();
  });

  // AC5
  it("opens a row's name with one click and saves what is typed", async () => {
    const onCall = jest.fn();
    const { row } = await findRow(/Other Ministry/, { onCall });

    userEvent.click(within(getCell(row, 'label')).getByText('Other Ministry'));

    const input = await within(getCell(row, 'label')).findByRole('textbox');
    userEvent.type(input, '{selectall}Books{enter}');

    await waitFor(() =>
      expect(onCall).toHaveGraphqlOperation('UpdateSubBudgetCategory', {
        input: {
          accountListId: 'account-list-1',
          attributes: { id: 'other-ministry', label: 'Books', amount: 1000 },
        },
      }),
    );
  });

  // AC6
  it('opens an amount with one click, saves it and updates the Total', async () => {
    const onCall = jest.fn();
    const { row, container } = await findRow(/Internet/, {
      index: 2,
      onCall,
    });

    userEvent.click(getCell(row, 'amount'));

    const input = await within(getCell(row, 'amount')).findByRole('spinbutton');
    userEvent.clear(input);
    userEvent.type(input, '150{enter}');

    await waitFor(() =>
      expect(onCall).toHaveGraphqlOperation('UpdateSubBudgetCategory', {
        input: {
          accountListId: 'account-list-1',
          attributes: { id: 'sub-1', label: 'Internet', amount: 150 },
        },
      }),
    );
    await waitFor(() =>
      expect(getCell(getTotalRow(container), 'amount')).toHaveTextContent(
        '$190',
      ),
    );
  });

  // AC7
  it('does not open the Total row', async () => {
    const { row, container } = await findRow(/Other Ministry/);
    const totalRow = getTotalRow(container);

    // Check right after each click, before another click could close a box
    // that opened by mistake
    userEvent.click(getCell(totalRow, 'label'));
    expect(editorIn(getCell(totalRow, 'label'))).not.toBeInTheDocument();
    userEvent.click(getCell(totalRow, 'amount'));
    expect(editorIn(getCell(totalRow, 'amount'))).not.toBeInTheDocument();

    // Control: one click opens an amount that can be changed
    userEvent.click(getCell(row, 'amount'));
    expect(
      await within(getCell(row, 'amount')).findByRole('spinbutton'),
    ).toBeInTheDocument();
  });

  // AC8
  it('does not open the name of a row MPDX filled in, but opens its amount', async () => {
    const { row } = await findRow(/Internet/, { index: 2 });

    userEvent.click(getCell(row, 'label'));
    expect(editorIn(getCell(row, 'label'))).not.toBeInTheDocument();

    userEvent.click(getCell(row, 'amount'));
    expect(
      await within(getCell(row, 'amount')).findByRole('spinbutton'),
    ).toBeInTheDocument();
    expect(editorIn(getCell(row, 'label'))).not.toBeInTheDocument();
  });

  // AC9
  it('opens nothing and saves nothing on a read-only goal', async () => {
    const onCall = jest.fn();
    const { row } = await findRow(/Other Ministry/, { readOnly: true, onCall });

    userEvent.click(getCell(row, 'label'));
    expect(editorIn(getCell(row, 'label'))).not.toBeInTheDocument();
    userEvent.click(getCell(row, 'amount'));
    expect(editorIn(getCell(row, 'amount'))).not.toBeInTheDocument();
    userEvent.keyboard('5{enter}');
    expect(editorIn(getCell(row, 'amount'))).not.toBeInTheDocument();

    expect(onCall).not.toHaveGraphqlOperation('UpdateSubBudgetCategory');
  });

  // AC10
  it('closes the box on Escape, puts back the old value and saves nothing', async () => {
    const onCall = jest.fn();
    const { row } = await findRow(/Other Ministry/, { onCall });

    userEvent.click(getCell(row, 'amount'));
    const input = await within(getCell(row, 'amount')).findByRole('spinbutton');
    userEvent.clear(input);
    userEvent.type(input, '999{escape}');

    await waitFor(() =>
      expect(editorIn(getCell(row, 'amount'))).not.toBeInTheDocument(),
    );
    expect(getCell(row, 'amount')).toHaveTextContent('$1,000');
    expect(onCall).not.toHaveGraphqlOperation('UpdateSubBudgetCategory');
  });

  // AC11
  it('saves on Tab and moves to the next box', async () => {
    const onCall = jest.fn();
    const { row } = await findRow(/Other Ministry/, { onCall });

    userEvent.click(within(getCell(row, 'label')).getByText('Other Ministry'));
    const input = await within(getCell(row, 'label')).findByRole('textbox');
    userEvent.clear(input);
    userEvent.type(input, 'Books');
    userEvent.tab();

    await waitFor(() =>
      expect(onCall).toHaveGraphqlOperation('UpdateSubBudgetCategory', {
        input: {
          accountListId: 'account-list-1',
          attributes: { id: 'other-ministry', label: 'Books', amount: 1000 },
        },
      }),
    );
    await waitFor(() =>
      expect(getCell(row, 'amount')).toContainElement(
        document.activeElement as HTMLElement,
      ),
    );
    expect(editorIn(getCell(row, 'label'))).not.toBeInTheDocument();
  });

  // AC12
  it('opens a selected box on Enter', async () => {
    const { row } = await findRow(/Other Ministry/);

    // A click selects the box (and, after this change, opens it). Escape
    // closes it but leaves it selected.
    userEvent.click(getCell(row, 'amount'));
    userEvent.keyboard('{escape}');
    await waitFor(() =>
      expect(editorIn(getCell(row, 'amount'))).not.toBeInTheDocument(),
    );

    userEvent.keyboard('{enter}');
    expect(
      await within(getCell(row, 'amount')).findByRole('spinbutton'),
    ).toBeInTheDocument();
  });

  // AC13
  it('deletes a row with the Delete button without opening a box', async () => {
    const onCall = jest.fn();
    const { row } = await findRow(/Other Ministry/, { onCall });

    userEvent.click(within(row).getByRole('menuitem', { name: 'Delete' }));

    await waitFor(() =>
      expect(onCall).toHaveGraphqlOperation('DeleteSubBudgetCategory', {
        input: { accountListId: 'account-list-1', id: 'other-ministry' },
      }),
    );
    expect(editorIn(getCell(row, 'label'))).not.toBeInTheDocument();
    expect(editorIn(getCell(row, 'amount'))).not.toBeInTheDocument();
  });

  // AC14
  it('opens an amount with one tap on a phone and keeps the phone layout', async () => {
    matchMediaMock({ width: '375px' });
    const { row } = await findRow(/Other Ministry/);

    userEvent.click(getCell(row, 'amount'));
    expect(
      await within(getCell(row, 'amount')).findByRole('spinbutton'),
    ).toBeInTheDocument();

    // Phones use taller rows to hold the larger Delete button
    expect(row.style.getPropertyValue('--height')).toBe('48px');
    expect(
      within(row).getByRole('menuitem', { name: 'Delete' }),
    ).toBeInTheDocument();
  });

  describe('AC15 selects what is in the box', () => {
    it('selects a name opened with one click', async () => {
      const { row } = await findRow(/Other Ministry/);

      userEvent.click(
        within(getCell(row, 'label')).getByText('Other Ministry'),
      );

      const input = await within(
        getCell(row, 'label'),
      ).findByRole<HTMLInputElement>('textbox');
      expect(input).toHaveValue('Other Ministry');
      await waitFor(() => {
        expect(input.selectionStart).toBe(0);
        expect(input.selectionEnd).toBe('Other Ministry'.length);
      });
    });

    // Number inputs have no selectionStart, so watch the selection call
    it('selects an amount opened with one click', async () => {
      const setSelectionRange = jest.spyOn(
        HTMLInputElement.prototype,
        'setSelectionRange',
      );
      const { row } = await findRow(/Other Ministry/);

      userEvent.click(getCell(row, 'amount'));

      await within(getCell(row, 'amount')).findByRole('spinbutton');
      await waitFor(() =>
        expect(setSelectionRange).toHaveBeenCalledWith(0, '1000'.length),
      );
    });

    it('selects an amount opened with Enter', async () => {
      const { row } = await findRow(/Other Ministry/);

      userEvent.click(getCell(row, 'amount'));
      userEvent.keyboard('{escape}');
      await waitFor(() =>
        expect(editorIn(getCell(row, 'amount'))).not.toBeInTheDocument(),
      );

      const setSelectionRange = jest.spyOn(
        HTMLInputElement.prototype,
        'setSelectionRange',
      );
      userEvent.keyboard('{enter}');

      await within(getCell(row, 'amount')).findByRole('spinbutton');
      await waitFor(() =>
        expect(setSelectionRange).toHaveBeenCalledWith(0, '1000'.length),
      );
    });
  });
});
