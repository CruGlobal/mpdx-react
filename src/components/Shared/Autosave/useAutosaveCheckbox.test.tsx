import React from 'react';
import { Checkbox } from '@mui/material';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useAutosaveCheckbox } from './useAutosaveCheckbox';

const saveValue = jest.fn();

interface TestComponentProps {
  value: boolean | null;
}

const TestComponent: React.FC<TestComponentProps> = ({ value }) => {
  const props = useAutosaveCheckbox({ value, saveValue });

  return <Checkbox inputProps={{ 'aria-label': 'Field' }} {...props} />;
};

// Jest fails the test on an unhandled rejection, so give a rejected save time
// to surface before the test ends
const flushRejections = () => new Promise((resolve) => setTimeout(resolve, 50));

describe('useAutosaveCheckbox', () => {
  beforeEach(() => {
    saveValue.mockResolvedValue(undefined);
  });

  it('starts checked when the saved value is true', () => {
    const { getByRole } = render(<TestComponent value={true} />);

    expect(getByRole('checkbox', { name: 'Field' })).toBeChecked();
  });

  it('starts unchecked when there is no saved value', () => {
    const { getByRole } = render(<TestComponent value={null} />);

    expect(getByRole('checkbox', { name: 'Field' })).not.toBeChecked();
  });

  it('saves the new value when checked', () => {
    const { getByRole } = render(<TestComponent value={false} />);

    userEvent.click(getByRole('checkbox', { name: 'Field' }));

    expect(saveValue).toHaveBeenCalledTimes(1);
    expect(saveValue).toHaveBeenCalledWith(true);
  });

  it('does not save when the box goes back to the saved value', () => {
    const { getByRole } = render(<TestComponent value={false} />);

    const checkbox = getByRole('checkbox', { name: 'Field' });
    userEvent.click(checkbox);
    userEvent.click(checkbox);

    expect(checkbox).not.toBeChecked();
    expect(saveValue).toHaveBeenCalledTimes(1);
    expect(saveValue).toHaveBeenCalledWith(true);
  });

  describe('when the save fails', () => {
    beforeEach(() => {
      saveValue.mockRejectedValue(new Error('Save failed'));
    });

    it('catches the failed save and keeps the box checked', async () => {
      const { getByRole } = render(<TestComponent value={false} />);

      const checkbox = getByRole('checkbox', { name: 'Field' });
      userEvent.click(checkbox);

      expect(saveValue).toHaveBeenCalledWith(true);
      await flushRejections();
      await waitFor(() => expect(checkbox).toBeChecked());
    });

    it('catches the failed save and keeps the box unchecked', async () => {
      const { getByRole } = render(<TestComponent value={true} />);

      const checkbox = getByRole('checkbox', { name: 'Field' });
      userEvent.click(checkbox);

      expect(saveValue).toHaveBeenCalledWith(false);
      await flushRejections();
      await waitFor(() => expect(checkbox).not.toBeChecked());
    });
  });
});
