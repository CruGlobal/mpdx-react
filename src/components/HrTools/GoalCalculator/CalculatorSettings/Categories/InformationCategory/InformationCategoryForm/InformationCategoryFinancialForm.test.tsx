import React from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GoalCalculatorTestWrapper } from '../../../../GoalCalculatorTestWrapper';
import { InformationCategory } from '../InformationCategory';
import { hrHubPayslipsLink } from './InformationCategoryFinancialForm';

const TestComponent: React.FC = () => (
  <GoalCalculatorTestWrapper>
    <InformationCategory />
  </GoalCalculatorTestWrapper>
);

describe('InformationCategoryFinancialForm', () => {
  it('links to the payslips page in the HR Hub', () => {
    const { getByRole } = render(<TestComponent />);

    const link = getByRole('link', { name: 'payslip in the HR Hub' });
    expect(link.parentElement).toHaveTextContent(
      'Find these amounts on your payslip in the HR Hub.',
    );
    expect(link).toHaveAttribute('href', hrHubPayslipsLink);
    expect(link).toHaveAttribute('target', '_blank');
  });

  it("points the spouse to their spouse's payslip", async () => {
    const { getByRole, findByRole } = render(<TestComponent />);

    userEvent.click(await findByRole('button', { name: 'View Jane' }));

    const link = getByRole('link', { name: "spouse's payslip in the HR Hub" });
    expect(link.parentElement).toHaveTextContent(
      "Find these amounts on your spouse's payslip in the HR Hub.",
    );
    expect(link).toHaveAttribute('href', hrHubPayslipsLink);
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
