import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { useSelectOnClick } from './useSelectOnClick';

const TestComponent: React.FC<{ withInput?: boolean }> = ({
  withInput = true,
}) => {
  const selectOnClick = useSelectOnClick();

  return (
    <div data-testid="root" {...selectOnClick}>
      {withInput && <input aria-label="Amount" defaultValue="50000" />}
      <span>Helper text</span>
    </div>
  );
};

const setup = () => {
  const utils = render(<TestComponent />);
  const input = utils.getByRole('textbox', {
    name: 'Amount',
  }) as HTMLInputElement;
  // Stand in for the browser placing the caret at the end of the value
  input.setSelectionRange(5, 5);
  return { ...utils, input };
};

describe('useSelectOnClick', () => {
  it('selects the whole value when a click focuses the input', () => {
    const { input } = setup();

    fireEvent.mouseDown(input);
    input.focus();
    fireEvent.click(input);

    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe(5);
  });

  it('selects the whole value when the click lands on the root around the input', () => {
    const { input, getByTestId } = setup();

    fireEvent.mouseDown(getByTestId('root'));
    fireEvent.click(getByTestId('root'));

    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe(5);
  });

  it('leaves the caret alone when the input was already focused at mouse down', () => {
    const { input } = setup();
    input.focus();
    input.setSelectionRange(2, 2);

    fireEvent.mouseDown(input);
    fireEvent.click(input);

    expect(input.selectionStart).toBe(2);
    expect(input.selectionEnd).toBe(2);
  });

  it('keeps a range the person dragged over', () => {
    const { input } = setup();

    fireEvent.mouseDown(input);
    input.setSelectionRange(1, 3);
    fireEvent.click(input);

    expect(input.selectionStart).toBe(1);
    expect(input.selectionEnd).toBe(3);
  });

  it('does not select on a click without a mouse down', () => {
    const { input } = setup();

    fireEvent.click(input);

    expect(input.selectionStart).toBe(5);
    expect(input.selectionEnd).toBe(5);
  });

  it('selects only once per mouse down', () => {
    const { input } = setup();

    fireEvent.mouseDown(input);
    fireEvent.click(input);
    expect(input.selectionStart).toBe(0);

    input.setSelectionRange(2, 2);
    fireEvent.click(input);

    expect(input.selectionStart).toBe(2);
    expect(input.selectionEnd).toBe(2);
  });

  it('does nothing when the root has no input', () => {
    const { getByTestId } = render(<TestComponent withInput={false} />);

    expect(() => {
      fireEvent.mouseDown(getByTestId('root'));
      fireEvent.click(getByTestId('root'));
    }).not.toThrow();
  });
});
