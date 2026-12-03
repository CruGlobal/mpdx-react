import React from 'react';
import { Checkbox } from '@mui/material';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useAutosaveCheckbox } from 'src/components/Shared/Autosave/useAutosaveCheckbox';

// Jest reports each rejected save left unhandled as a test failure, so a
// failing-save test passing proves the failed save was caught.

const saveValue = jest.fn();

interface TestComponentProps {
  value: boolean;
}

const TestComponent: React.FC<TestComponentProps> = ({ value }) => {
  const props = useAutosaveCheckbox({ value, saveValue });

  return <Checkbox inputProps={{ 'aria-label': 'Split cap' }} {...props} />;
};

// Let the rejected save settle so an unhandled rejection would surface
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

describe('MPDX-10451 useAutosaveCheckbox', () => {
  beforeEach(() => {
    saveValue.mockReset();
  });

  describe('when the save fails', () => {
    beforeEach(() => {
      saveValue.mockRejectedValue(new Error('Save failed'));
    });

    it('catches a failed save when checked', async () => {
      const { getByRole } = render(<TestComponent value={false} />);

      userEvent.click(getByRole('checkbox', { name: 'Split cap' }));

      expect(saveValue).toHaveBeenCalledWith(true);
      await settle();
    });

    it('catches a failed save when unchecked', async () => {
      const { getByRole } = render(<TestComponent value={true} />);

      userEvent.click(getByRole('checkbox', { name: 'Split cap' }));

      expect(saveValue).toHaveBeenCalledWith(false);
      await settle();
    });
  });

  it('saves the new value when it differs from the saved value', () => {
    saveValue.mockResolvedValue(undefined);
    const { getByRole } = render(<TestComponent value={false} />);

    userEvent.click(getByRole('checkbox', { name: 'Split cap' }));

    expect(saveValue).toHaveBeenCalledTimes(1);
    expect(saveValue).toHaveBeenCalledWith(true);
  });

  it('does not save when the box returns to the saved value', () => {
    saveValue.mockResolvedValue(undefined);
    const { getByRole } = render(<TestComponent value={false} />);

    const checkbox = getByRole('checkbox', { name: 'Split cap' });
    userEvent.click(checkbox);
    userEvent.click(checkbox);

    // The first click saves true; the second puts it back to the saved false
    expect(saveValue).toHaveBeenCalledTimes(1);
  });
});
