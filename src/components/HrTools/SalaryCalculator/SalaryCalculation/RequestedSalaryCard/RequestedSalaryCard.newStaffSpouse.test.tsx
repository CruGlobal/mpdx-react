import { render, waitFor } from '@testing-library/react';
import { SalaryRequestPayOption } from 'src/graphql/types.generated';
import { SalaryCalculatorTestWrapperProps } from '../../SalaryCalculatorTestWrapper';
import {
  TestComponent,
  defaultSalaryMock,
} from './requestedSalaryCardTestUtils';

describe('RequestedSalaryCard', () => {
  describe('with a new staff spouse', () => {
    const newStaffSpouse: Partial<SalaryCalculatorTestWrapperProps> = {
      salaryRequestMock: {
        ...defaultSalaryMock,
        newStaffSpouse: {
          payOptions: [SalaryRequestPayOption.Full],
          payOption: SalaryRequestPayOption.Full,
          delayedPayroll: false,
          previouslyHiredRequired: false,
          fullSalary: 42000,
          salary: 42000,
        },
      },
      hcmSpouse: {
        salaryRequestEligible: false,
        currentSalary: { grossSalaryAmount: 20001 },
      },
      effectiveSalaryRequestMock: null,
    };

    it('leaves the spouse out of the lowest salary and shows no current salary or minimum for them', async () => {
      const { getByRole, getByTestId } = render(
        <TestComponent {...newStaffSpouse} />,
      );

      await waitFor(
        () =>
          expect(getByRole('table')).toHaveTableStructure({
            columnHeaders: ['Category', 'John', 'Jane'],
            rowHeaders: [
              'Current Requested Salary',
              'Minimum Salary',
              'Maximum Allowable Salary (CAP)',
              'Requested Salary',
            ],
            cells: [
              [expect.anything(), '–'],
              ['$10,003.00', '–'],
              ['$10,004.00', '$20,004.00'],
              [
                expect.stringContaining('Requested salary'),
                expect.stringContaining('$42,000.00'),
              ],
            ],
          }),
        { timeout: 10000 },
      );
      expect(getByTestId('RequestedSalaryCard-message')).toHaveTextContent(
        'the lowest salary you can request is $10,003.00',
      );
      expect(getByTestId('RequestedSalaryCard-message')).not.toHaveTextContent(
        'Jane',
      );
    });
  });
});
