import React from 'react';
import { render, waitFor, within } from '@testing-library/react';
import { DeepPartial } from 'ts-essentials';
import {
  SalaryRequestPayOption,
  SalaryRequestStatusEnum,
} from 'src/graphql/types.generated';
import { SalaryCalculationQuery } from '../SalaryCalculatorContext/SalaryCalculation.generated';
import {
  SalaryCalculatorTestWrapper,
  SalaryCalculatorTestWrapperProps,
} from '../SalaryCalculatorTestWrapper';
import { SalaryCalculationCard } from './SalaryCalculationCard';

const defaultSalaryMock: DeepPartial<SalaryCalculationQuery['salaryRequest']> =
  {
    salary: 10000,
    spouseSalary: 20000,
    calculations: {
      annualBase: 10001,
      requestedSeca: 10002,
      secaEstimatedFraction: 0.22,
      requestedWithSeca: 10003,
      minimumRequiredSalary: 10004,
      contributing403bFraction: 0.1234,
      non403bFraction: 0.8766,
      requestedGross: 10005,
    },
    spouseCalculations: {
      annualBase: 20001,
      requestedSeca: 20002,
      secaEstimatedFraction: 0.22,
      requestedWithSeca: 20003,
      minimumRequiredSalary: 20004,
      contributing403bFraction: 0.2345,
      non403bFraction: 0.7655,
      requestedGross: 20005,
    },
  };

const newStaffSpouse = {
  payOptions: [SalaryRequestPayOption.Full],
  payOption: SalaryRequestPayOption.Full,
  delayedPayroll: false,
  previouslyHiredRequired: false,
  fullSalary: 42000,
  salary: 42000,
};

const TestComponent: React.FC<SalaryCalculatorTestWrapperProps> = (props) => (
  <SalaryCalculatorTestWrapper salaryRequestMock={defaultSalaryMock} {...props}>
    <SalaryCalculationCard />
  </SalaryCalculatorTestWrapper>
);

describe('SalaryCalculationCard', () => {
  it('should render table headers and cells with formatted currency and percentage values', async () => {
    const { getByRole } = render(<TestComponent />);

    await waitFor(() =>
      expect(getByRole('table')).toHaveTableStructure({
        columnHeaders: ['Category', 'John', 'Jane'],
        cells: [
          [
            '10. Requested SalaryBefore SECA and 403(b)',
            '$10,000.00',
            '$20,000.00',
          ],
          [
            '11. SECA(If applicable) Line 10 × 0.22',
            '$10,002.00',
            '$20,002.00',
          ],
          [
            '12. SubtotalLine 10 + Line 11This amount must be at least $10,004.00',
            '$10,003.00',
            '$20,003.00',
          ],
          ['13. 403(b) Contribution'],
          ['a. Tax-deferred (before tax) percentage', '5.00%', '8.00%'],
          ['b. Roth (after-tax) percentage', '12.00%', '10.00%'],
          ['c. Total ContributionLine 13a + 13b', '12.34%', '23.45%'],
          ['d. 1.00 minus 403(b) percentage', '0.8766', '0.7655'],
          [
            '14. Gross SalaryLine 12 ÷ Line 13dIf this amount is greater than your CAP (the lesser of line 9a or 9b), it must be approved.',
            '$10,005.00',
            '$20,005.00',
          ],
        ],
      }),
    );
  });

  it('should render fewer table headers and cells when single', async () => {
    const { getAllByRole, getByRole } = render(
      <TestComponent hasSpouse={false} />,
    );

    await waitFor(() =>
      expect(getByRole('table')).toHaveTableStructure({
        columnHeaders: ['Category', 'John'],
      }),
    );

    // 8 rows with 2 cells each and 1 row (row 13) with one cell
    expect(getAllByRole('cell').length).toBe(17);
  });

  it("shows a new staff spouse's line 10 as their pay choice salary, which the request does not hold until submit", async () => {
    const { findByRole, getByRole } = render(
      <TestComponent
        salaryRequestMock={{
          ...defaultSalaryMock,
          spouseSalary: null,
          newStaffSpouse,
        }}
        hcmSpouse={{ salaryRequestEligible: false }}
      />,
    );

    await findByRole('columnheader', { name: 'Jane' });
    const row = getByRole('row', { name: /10\. Requested Salary/ });
    const [, userCell, spouseCell] = within(row).getAllByRole('cell');
    expect(userCell).toHaveTextContent('$10,000.00');
    expect(spouseCell).toHaveTextContent('$42,000.00');
  });

  it("shows a sent request's new staff spouse line 10 as the salary saved at submit", async () => {
    const { findByRole, getByRole } = render(
      <TestComponent
        salaryRequestMock={{
          ...defaultSalaryMock,
          status: SalaryRequestStatusEnum.Pending,
          spouseSalary: 40000,
          newStaffSpouse,
        }}
        hcmSpouse={{ salaryRequestEligible: false }}
      />,
    );

    await findByRole('columnheader', { name: 'Jane' });
    const row = getByRole('row', { name: /10\. Requested Salary/ });
    const [, userCell, spouseCell] = within(row).getAllByRole('cell');
    expect(userCell).toHaveTextContent('$10,000.00');
    expect(spouseCell).toHaveTextContent('$40,000.00');
  });

  it("shows a new staff spouse's 403(b) as their goal's rate, not their HCM elections", async () => {
    const { findByRole, getByRole } = render(
      <TestComponent
        salaryRequestMock={{ ...defaultSalaryMock, newStaffSpouse }}
        hcmSpouse={{ salaryRequestEligible: false }}
      />,
    );

    await findByRole('columnheader', { name: 'Jane' });
    expect(
      getByRole('row', { name: /a\. Tax-deferred/ }),
    ).not.toHaveTextContent('8.00%');
    expect(getByRole('row', { name: /b\. Roth/ })).not.toHaveTextContent(
      '10.00%',
    );
    expect(
      getByRole('row', { name: /c\. Total Contribution/ }),
    ).toHaveTextContent('23.45%');
  });
});
