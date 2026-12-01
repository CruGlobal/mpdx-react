import React from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GoalCalculatorTestWrapper } from '../../../../GoalCalculatorTestWrapper';
import { InformationCategory } from '../InformationCategory';

const TestComponent: React.FC = () => (
  <GoalCalculatorTestWrapper>
    <InformationCategory />
  </GoalCalculatorTestWrapper>
);

describe('InformationCategoryFinancialForm', () => {
  it('gives the steps to find the payslip in the HR Hub', () => {
    const { getByRole } = render(<TestComponent />);

    const link = getByRole('link', { name: 'hr.cru.org' });
    expect(link.parentElement).toHaveTextContent(
      'Find these amounts on your payslip. Go to hr.cru.org, click Pay, then My Payslips, then Payslip Preview.',
    );
    expect(link).toHaveAttribute('href', 'https://hr.cru.org');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it("points the spouse to their spouse's payslip", async () => {
    const { getByRole, findByRole } = render(<TestComponent />);

    userEvent.click(await findByRole('button', { name: 'View Jane' }));

    const link = getByRole('link', { name: 'hr.cru.org' });
    expect(link.parentElement).toHaveTextContent(
      "Find these amounts on your spouse's payslip. Go to hr.cru.org, click Pay, then My Payslips, then Payslip Preview.",
    );
    expect(link).toHaveAttribute('href', 'https://hr.cru.org');
  });

  it('uses the payslip names for net payment and housing allowance', async () => {
    const { getByRole } = render(<TestComponent />);

    await waitFor(() =>
      expect(
        getByRole('spinbutton', { name: 'Net Payment Per Paycheck' }),
      ).toHaveValue(2500),
    );
    expect(
      getByRole('spinbutton', { name: 'Housing Allowance (MHA) Per Paycheck' }),
    ).toHaveValue(1000);
  });

  it('uses the payslip names in the spouse view', async () => {
    const { getByRole, findByRole } = render(<TestComponent />);

    userEvent.click(await findByRole('button', { name: 'View Jane' }));

    await waitFor(() =>
      expect(
        getByRole('spinbutton', { name: 'Spouse Net Payment Per Paycheck' }),
      ).toHaveValue(2000),
    );
    expect(
      getByRole('spinbutton', {
        name: 'Spouse Housing Allowance (MHA) Per Paycheck',
      }),
    ).toHaveValue(500);
  });
});
