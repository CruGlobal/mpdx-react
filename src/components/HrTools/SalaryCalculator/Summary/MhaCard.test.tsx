import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { DeepPartial } from 'ts-essentials';
import { SalaryRequestPayOption } from 'src/graphql/types.generated';
import { SalaryCalculationQuery } from '../SalaryCalculatorContext/SalaryCalculation.generated';
import {
  SalaryCalculatorTestWrapper,
  SalaryCalculatorTestWrapperProps,
} from '../SalaryCalculatorTestWrapper';
import { MhaCard } from './MhaCard';

const defaultSalaryMock: DeepPartial<SalaryCalculationQuery['salaryRequest']> =
  {
    calculations: {
      minimumRequiredSalary: 10001,
      requestedAboveMinimum: 10002,
      requestedMha: 10003,
      requestedAboveMha: 10004,
      taxableCompensation: 10005,
      contributing403bAmount: 10006,
      contributingTaxDeferredAmount: 10007,
      contributingRothAmount: 10008,
      annualCompensation: 10009,
    },
    spouseCalculations: {
      minimumRequiredSalary: 20001,
      requestedAboveMinimum: 20002,
      requestedMha: 20003,
      requestedAboveMha: 20004,
      taxableCompensation: 20005,
      contributing403bAmount: 20006,
      contributingTaxDeferredAmount: 20007,
      contributingRothAmount: 20008,
      annualCompensation: 20009,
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
    <MhaCard />
  </SalaryCalculatorTestWrapper>
);

describe('MhaCard', () => {
  it('should render table headers and cells with formatted currency values', async () => {
    const { getByRole } = render(<TestComponent />);

    await waitFor(() =>
      expect(getByRole('table')).toHaveTableStructure({
        columnHeaders: ['Category', 'John', 'Jane'],
        cells: [
          ['15. Minimum Required Salary', '$10,001.00', '$20,001.00'],
          ['16. SubtotalLine 12 - Line 15', '$10,002.00', '$20,002.00'],
          [
            "17. Minister's Housing AllowanceUse the lesser of line 16 or your CCC Board approved amount.",
            '$10,003.00',
            '$20,003.00',
          ],
          [
            '18. SubtotalLine 16 - Line 17Enter the greater of this amount or zero.',
            '$10,004.00',
            '$20,004.00',
          ],
          ['19. Minimum Required Salary', '$10,001.00', '$20,001.00'],
          ['20. CompensationLine 18 + Line 19', '$10,005.00', '$20,005.00'],
          ['21. 403(b) AmountLine 14 - Line 12', '$10,006.00', '$20,006.00'],
          [
            'a. Tax-deferred (before tax) AmountNot taxed now',
            '$10,007.00',
            '$20,007.00',
          ],
          ['b. Roth (after-tax) AmountTaxed now', '$10,008.00', '$20,008.00'],
          ['c. Total AmountLine 21a + Line 21b', '$10,006.00', '$20,006.00'],
          [
            '22. Annual Compensation RateLine 20 + Line 21c',
            '$10,009.00',
            '$20,009.00',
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

    // 11 rows with 2 cells each
    expect(getAllByRole('cell').length).toBe(22);
  });

  it('shows no MHA for a new staff spouse', async () => {
    const { findByRole } = render(
      <TestComponent
        salaryRequestMock={{ ...defaultSalaryMock, newStaffSpouse }}
        hcmSpouse={{ salaryRequestEligible: false }}
      />,
    );

    await findByRole('columnheader', { name: 'Jane' });
    const row = await findByRole('row', { name: /17\. Minister's Housing/ });
    expect(row).toHaveTextContent('$10,003.00');
    expect(row).not.toHaveTextContent('$20,003.00');
  });
});
