import React, { useEffect } from 'react';
import { render } from '@testing-library/react';
import { FormikProvider, useFormik } from 'formik';
import i18n from 'src/lib/i18n';
import { CompleteFormValues } from '../AdditionalSalaryRequest';
import {
  getFieldConfig,
  useAdditionalSalaryRequest,
} from '../Shared/AdditionalSalaryRequestContext';
import { defaultCompleteFormValues } from '../Shared/CompleteForm.mock';
import { ValidationAlert } from './ValidationAlert';

jest.mock('../Shared/AdditionalSalaryRequestContext', () => ({
  ...jest.requireActual('../Shared/AdditionalSalaryRequestContext'),
  useAdditionalSalaryRequest: jest.fn(),
}));

const moveLine =
  "Move this year's salary not received to Previous Year's Salary Not Received.";

interface RenderOptions {
  currentYearSalaryNotReceived: string;
  currentYearBackpayAllowed: boolean;
  submitOnMount?: boolean;
}

// No schema, so the move line is the only thing that can raise the alert
const TestForm: React.FC<Omit<RenderOptions, 'currentYearBackpayAllowed'>> = ({
  currentYearSalaryNotReceived,
  submitOnMount = true,
}) => {
  const formik = useFormik<CompleteFormValues>({
    initialValues: {
      ...defaultCompleteFormValues,
      currentYearSalaryNotReceived,
    },
    onSubmit: () => {},
  });

  useEffect(() => {
    if (submitOnMount) {
      formik.submitForm();
    }
  }, []);

  return (
    <FormikProvider value={formik}>
      <ValidationAlert />
    </FormikProvider>
  );
};

const renderComponent = ({
  currentYearBackpayAllowed,
  ...formOptions
}: RenderOptions) => {
  (useAdditionalSalaryRequest as jest.Mock).mockReturnValue({
    salaryInfo: null,
    isInternational: false,
    fieldConfig: getFieldConfig(i18n.t),
    requestData: {
      latestAdditionalSalaryRequest: {
        currentYearBackpayAllowed,
        currentYearSalaryNotReceived: 0,
      },
    },
  });

  return render(<TestForm {...formOptions} />);
};

describe('ValidationAlert current-year backpay window', () => {
  it('asks to move a current-year amount while the window is closed', async () => {
    const { findByRole, getByText } = renderComponent({
      currentYearSalaryNotReceived: '500',
      currentYearBackpayAllowed: false,
    });

    expect(await findByRole('alert')).toBeInTheDocument();
    expect(getByText(moveLine)).toBeInTheDocument();
  });

  it('has no move line once the current-year amount is $0', async () => {
    const { findByRole } = renderComponent({
      currentYearSalaryNotReceived: '0',
      currentYearBackpayAllowed: false,
    });

    await expect(
      findByRole('alert', undefined, { timeout: 500 }),
    ).rejects.toThrow();
  });

  it('has no move line while the window is open', async () => {
    const { findByRole } = renderComponent({
      currentYearSalaryNotReceived: '500',
      currentYearBackpayAllowed: true,
    });

    await expect(
      findByRole('alert', undefined, { timeout: 500 }),
    ).rejects.toThrow();
  });

  it('waits for a submit before asking to move the amount', async () => {
    const { findByRole } = renderComponent({
      currentYearSalaryNotReceived: '500',
      currentYearBackpayAllowed: false,
      submitOnMount: false,
    });

    await expect(
      findByRole('alert', undefined, { timeout: 500 }),
    ).rejects.toThrow();
  });
});
