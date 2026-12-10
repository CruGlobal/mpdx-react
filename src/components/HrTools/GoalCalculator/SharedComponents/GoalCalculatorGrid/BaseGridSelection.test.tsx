import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import theme from 'src/theme';
import { BaseGrid, selectEditInput } from './BaseGrid';

const getCell = (row: HTMLElement, field: string): HTMLElement => {
  const cell = row.querySelector<HTMLElement>(`[data-field="${field}"]`);
  if (!cell) {
    throw new Error(`No ${field} cell in the row`);
  }
  return cell;
};

// Puts an element on the page and gives it focus
const addFocused = <T extends HTMLElement>(element: T): T => {
  document.body.appendChild(element);
  element.focus();
  return element;
};

const makeInput = (type: 'text' | 'number', value: string) => {
  const input = document.createElement('input');
  input.type = type;
  input.value = value;
  return input;
};

describe('selectEditInput', () => {
  afterEach(() => {
    document.body.replaceChildren();
    jest.restoreAllMocks();
  });

  it('selects all of a focused text input and keeps its text', async () => {
    const input = addFocused(makeInput('text', 'New Expense'));

    selectEditInput();

    await waitFor(() => {
      expect(input.selectionStart).toBe(0);
      expect(input.selectionEnd).toBe('New Expense'.length);
    });
    expect(input).toHaveValue('New Expense');
    expect(input.type).toBe('text');
  });

  // Number inputs have no selectionStart, so watch the selection call
  it('selects all of a focused number input and leaves it a number input', async () => {
    const setSelectionRange = jest.spyOn(
      HTMLInputElement.prototype,
      'setSelectionRange',
    );
    const input = addFocused(makeInput('number', '1500'));

    selectEditInput();

    await waitFor(() =>
      expect(setSelectionRange).toHaveBeenCalledWith(0, '1500'.length),
    );
    expect(input.type).toBe('number');
    expect(input).toHaveValue(1500);
  });

  it('does nothing when no input has focus', async () => {
    const setSelectionRange = jest.spyOn(
      HTMLInputElement.prototype,
      'setSelectionRange',
    );
    addFocused(document.createElement('button'));

    expect(() => selectEditInput()).not.toThrow();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(setSelectionRange).not.toHaveBeenCalled();
  });

  // In a real browser, a new row's editor can take focus a frame after
  // selectEditInput is called. These tests run each frame by hand.
  describe('when the editor takes focus late', () => {
    let frames: FrameRequestCallback[];

    // Runs the frames that are waiting, like the browser drawing once
    const runFrame = () => {
      const waiting = frames;
      frames = [];
      waiting.forEach((callback) => callback(performance.now()));
    };

    beforeEach(() => {
      frames = [];
      jest
        .spyOn(window, 'requestAnimationFrame')
        .mockImplementation((callback) => {
          frames.push(callback);
          return frames.length;
        });
    });

    it('selects the text of an input that takes focus a frame later', () => {
      selectEditInput();
      runFrame();

      const input = addFocused(makeInput('text', 'New Expense'));
      expect(input.selectionStart).toBe('New Expense'.length);

      runFrame();
      runFrame();

      expect(input.selectionStart).toBe(0);
      expect(input.selectionEnd).toBe('New Expense'.length);
      expect(input).toHaveValue('New Expense');
    });

    it('stops waiting without an error when no input ever takes focus', () => {
      const setSelectionRange = jest.spyOn(
        HTMLInputElement.prototype,
        'setSelectionRange',
      );

      selectEditInput();
      expect(() => {
        for (let frame = 0; frame < 20; frame++) {
          runFrame();
        }
      }).not.toThrow();

      expect(frames).toHaveLength(0);
      expect(setSelectionRange).not.toHaveBeenCalled();
    });
  });
});

// Every BaseGrid that doesn't pass its own onCellEditStart, like the PDS
// Reimbursable Expenses table, selects what is in a box when it opens
describe('BaseGrid opening a box', () => {
  const TestComponent: React.FC = () => (
    <ThemeProvider theme={theme}>
      <BaseGrid
        rows={[{ id: 'rent', label: 'Rent', amount: 500 }]}
        columns={[
          { field: 'label', editable: true },
          { field: 'amount', editable: true, type: 'number' },
        ]}
      />
    </ThemeProvider>
  );

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('selects a name opened with a double-click and keeps its text', async () => {
    const { findByRole } = render(<TestComponent />);
    const row = await findByRole('row', { name: /Rent/ });

    userEvent.dblClick(getCell(row, 'label'));

    const input = await within(
      getCell(row, 'label'),
    ).findByRole<HTMLInputElement>('textbox');
    await waitFor(() => {
      expect(input.selectionStart).toBe(0);
      expect(input.selectionEnd).toBe('Rent'.length);
    });
    expect(input).toHaveValue('Rent');
  });

  it('leaves a name unselected when typing opens it', async () => {
    const select = jest.spyOn(HTMLInputElement.prototype, 'select');
    const { findByRole } = render(<TestComponent />);
    const row = await findByRole('row', { name: /Rent/ });

    userEvent.click(getCell(row, 'label'));
    userEvent.keyboard('B');

    await within(getCell(row, 'label')).findByRole('textbox');
    // Give a select-all the frames it would need to run
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(select).not.toHaveBeenCalled();
  });

  it('selects an amount opened with a double-click', async () => {
    const setSelectionRange = jest.spyOn(
      HTMLInputElement.prototype,
      'setSelectionRange',
    );
    const { findByRole } = render(<TestComponent />);
    const row = await findByRole('row', { name: /Rent/ });

    userEvent.dblClick(getCell(row, 'amount'));

    await within(getCell(row, 'amount')).findByRole('spinbutton');
    await waitFor(() =>
      expect(setSelectionRange).toHaveBeenCalledWith(0, '500'.length),
    );
  });
});
