import React from 'react';
import { TextField } from '@mui/material';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as yup from 'yup';
import { useCustomAutoSave } from 'src/components/HrTools/Shared/CalculationReports/CustomAutosave/useCustomAutosave';

// Jest fails the test if a rejected save is left unhandled, so each test
// passing proves the failed save was caught.

const saveValue = jest.fn();

const TestComponent: React.FC = () => {
  const props = useCustomAutoSave({
    value: 50,
    saveValue,
    fieldName: 'rentalValue',
    schema: yup.object({ rentalValue: yup.number().nullable() }),
    setFieldValue: jest.fn(),
    setFieldTouched: jest.fn(),
    submitCount: 0,
    disabled: false,
  });

  return <TextField label="Rental Value" {...props} />;
};

// Let the rejected save settle so an unhandled rejection would surface
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

describe('MPDX-10394 useCustomAutoSave failed saves', () => {
  beforeEach(() => {
    saveValue.mockReset();
    saveValue.mockRejectedValue(new Error('Save failed'));
  });

  it('catches a failed save of a new value on blur', async () => {
    const { getByRole } = render(<TestComponent />);

    const input = getByRole('textbox', { name: 'Rental Value' });
    userEvent.clear(input);
    userEvent.type(input, '75');
    userEvent.tab();

    expect(saveValue).toHaveBeenCalledWith(75);
    await settle();
  });

  it('catches a failed save when the field is cleared on blur', async () => {
    const { getByRole } = render(<TestComponent />);

    const input = getByRole('textbox', { name: 'Rental Value' });
    userEvent.clear(input);
    userEvent.tab();

    expect(saveValue).toHaveBeenCalledWith(null);
    await settle();
  });
});
