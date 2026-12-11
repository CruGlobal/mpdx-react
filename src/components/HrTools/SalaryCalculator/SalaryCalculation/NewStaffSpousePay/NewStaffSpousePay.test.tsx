import { render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Delayed,
  Partial,
  TestComponent,
  answered,
  expectContinueStaysDisabled,
  hiredQuestion,
  leaveGroup,
  notHiredYet,
  payQuestion,
  updateAttributes,
} from './newStaffSpousePayTestUtils';

describe('NewStaffSpousePay', () => {
  it('renders nothing without a new staff spouse', async () => {
    const { findByText, queryByRole } = render(
      <TestComponent salaryRequest={{ newStaffSpouse: null }} />,
    );

    await findByText('HCM loaded');
    expect(
      queryByRole('radiogroup', { name: payQuestion }),
    ).not.toBeInTheDocument();
  });

  it('checks the stored choice', async () => {
    const { findByRole } = render(
      <TestComponent
        salaryRequest={{
          ...answered,
          newStaffSpouse: { ...notHiredYet, payOption: Partial },
          spousePayOption: Partial,
          spousePartialSalary: 20000,
        }}
      />,
    );

    expect(await findByRole('radio', { name: /Partial Pay/ })).toBeChecked();
  });

  it('asks for the partial amount only on Partial Pay', async () => {
    const { findByRole, queryByRole, rerender } = render(<TestComponent />);

    expect(await findByRole('radio', { name: /Full Pay/ })).toBeChecked();
    expect(
      queryByRole('textbox', { name: /partial salary/i }),
    ).not.toBeInTheDocument();

    rerender(
      <TestComponent
        salaryRequest={{ ...answered, spousePayOption: Partial }}
      />,
    );
    expect(
      await findByRole('textbox', { name: /partial salary/i }),
    ).toBeInTheDocument();
  });

  it('saves the pay choice without a spouse salary', async () => {
    const onCall = jest.fn();
    const { findByRole } = render(<TestComponent onCall={onCall} />);

    userEvent.click(await findByRole('radio', { name: /Partial Pay/ }));

    await waitFor(() =>
      expect(onCall).toHaveGraphqlOperation('UpdateSalaryCalculation', {
        input: { attributes: { spousePayOption: Partial } },
      }),
    );
    updateAttributes(onCall).forEach((attributes) =>
      expect(attributes).not.toHaveProperty('spouseSalary'),
    );
  });

  it('keeps a Full Pay choice when the hired-before answer becomes yes', async () => {
    const onCall = jest.fn();
    const { findByRole } = render(<TestComponent onCall={onCall} />);

    const question = await findByRole('radiogroup', { name: hiredQuestion });
    userEvent.click(within(question).getByRole('radio', { name: 'Yes' }));

    await waitFor(() =>
      expect(onCall).toHaveGraphqlOperation('UpdateSalaryCalculation', {
        input: { attributes: { spousePreviouslyHired: true } },
      }),
    );
    expect(updateAttributes(onCall)[0]).not.toHaveProperty('spousePayOption');
  });

  it('treats a stored Delayed Payroll choice as no choice once Cru hired the spouse before', async () => {
    const { findByRole, getByText, getByRole } = render(
      <TestComponent
        salaryRequest={{
          ...answered,
          newStaffSpouse: { ...notHiredYet, payOption: Delayed },
          spousePayOption: Delayed,
          spousePreviouslyHired: true,
        }}
      />,
    );

    expect(
      await findByRole('radio', { name: /Delayed Payroll/ }),
    ).toBeDisabled();
    expect(getByRole('radio', { name: /Delayed Payroll/ })).not.toBeChecked();
    leaveGroup(getByRole('radiogroup', { name: payQuestion }));
    expect(
      getByText('Choose how your spouse will be paid.'),
    ).toBeInTheDocument();
    await expectContinueStaysDisabled(getByRole);
  });

  it('explains Delayed Payroll the senior chose and still lets them change it', async () => {
    const { findByRole, getByRole } = render(
      <TestComponent
        salaryRequest={{
          ...answered,
          newStaffSpouse: {
            ...notHiredYet,
            payOption: Delayed,
            delayedPayroll: true,
            salary: 0,
          },
          spousePayOption: Delayed,
          spouseCalculations: null,
          calculations: { combinedCap: 85000 },
        }}
      />,
    );

    expect(await findByRole('alert')).toHaveTextContent(
      'paid $0 until HR hires them',
    );
    expect(getByRole('alert')).toHaveTextContent('$85,000.00');
    expect(getByRole('radio', { name: /Delayed Payroll/ })).toBeChecked();
    expect(getByRole('radio', { name: /Full Pay/ })).toBeEnabled();
    expect(getByRole('radio', { name: /Partial Pay/ })).toBeEnabled();
  });

  it('locks Delayed Payroll set by HR and tells the senior how to come off it', async () => {
    const { findByRole, getByRole } = render(
      <TestComponent
        salaryRequest={{
          newStaffSpouse: {
            ...notHiredYet,
            payOptions: [Delayed],
            payOption: Delayed,
            delayedPayroll: true,
            previouslyHiredRequired: false,
            salary: 0,
          },
          spousePayOption: null,
          spouseCalculations: null,
        }}
      />,
    );

    expect(await findByRole('alert')).toHaveTextContent('HR@cru.org');
    expect(getByRole('radio', { name: /Delayed Payroll/ })).toBeChecked();
    expect(getByRole('radio', { name: /Delayed Payroll/ })).toBeDisabled();
    await waitFor(() =>
      expect(getByRole('button', { name: 'Continue' })).toBeEnabled(),
    );
  });

  it('shows the choices read-only in view mode', async () => {
    const { findByRole, getByRole, queryByText } = render(
      <TestComponent
        editing={false}
        salaryRequest={{ ...answered, spousePayOption: null }}
      />,
    );

    expect(await findByRole('radio', { name: /Full Pay/ })).toBeDisabled();
    const question = getByRole('radiogroup', { name: hiredQuestion });
    expect(within(question).getByRole('radio', { name: 'Yes' })).toBeDisabled();
    leaveGroup(getByRole('radiogroup', { name: payQuestion }));
    expect(
      queryByText('Choose how your spouse will be paid.'),
    ).not.toBeInTheDocument();
  });
});
