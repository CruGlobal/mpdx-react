import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { hcmSpouseMock } from '../../SalaryCalculatorTestWrapper';
import {
  TestComponent,
  approvedSalaryMock,
  defaultSalaryMock,
} from './requestedSalaryCardTestUtils';

describe('RequestedSalaryCard', () => {
  describe('married', () => {
    it('should render explanation message', async () => {
      const { getByTestId } = render(<TestComponent />);

      await waitFor(() =>
        expect(getByTestId('RequestedSalaryCard-message')).toHaveTextContent(
          "Below, enter the annual salary amount you would like to request. \
This salary level includes taxes (local, state, and federal) and Minister's Housing Allowance. \
It does not include either Social Security (SECA) or 403b. They will be added in later. \
Because of IRS and Cru requirements, the lowest salary you can request is $10,003.00 (MHA + $10,002.00 - SECA) for John \
and $20,003.00 (MHA + $20,002.00 - SECA) for Jane. \
As you set your salary level, the amount you receive should reflect the amount of time you work in ministry.",
        ),
      );
    });

    it('should render table headers and cells with formatted currency', async () => {
      const { getByRole } = render(<TestComponent />);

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
              ['$11,111.00', '$22,222.00'],
              ['$10,003.00', '$20,003.00'],
              ['$10,004.00', '$20,004.00'],
              // The requested salary inputs
              [
                expect.stringContaining('Requested salary'),
                expect.stringContaining('Spouse requested salary'),
              ],
            ],
          }),
        { timeout: 10000 },
      );
    });

    it('should not render the estimate tooltip when there is an approved salary request', async () => {
      const { getByRole, queryByTestId } = render(<TestComponent />);

      await waitFor(
        () =>
          expect(getByRole('table')).toHaveTableStructure({
            cells: [
              ['$11,111.00', '$22,222.00'],
              ['$10,003.00', '$20,003.00'],
              ['$10,004.00', '$20,004.00'],
              [
                expect.stringContaining('Requested salary'),
                expect.stringContaining('Spouse requested salary'),
              ],
            ],
          }),
        { timeout: 10000 },
      );
      expect(
        queryByTestId('RequestedSalaryCard-estimateIcon'),
      ).not.toBeInTheDocument();
    });

    it('should render an estimate from HCM when there is no approved salary request', async () => {
      const { getByRole, getAllByTestId, findByRole } = render(
        <TestComponent effectiveSalaryRequestMock={null} />,
      );

      await waitFor(() =>
        expect(getByRole('table')).toHaveTableStructure({
          cells: [
            // 10001 * 0.851 / 1 = 8510.85 and 20001 * 0.9 / 1.1 = 16364.45
            [
              '$8,511Estimate - confirm in HCM',
              '$16,364Estimate - confirm in HCM',
            ],
            ['$10,003.00', '$20,003.00'],
            ['$10,004.00', '$20,004.00'],
            // The requested salary inputs
            [
              expect.stringContaining('Requested salary'),
              expect.stringContaining('Spouse requested salary'),
            ],
          ],
        }),
      );
      expect(getAllByTestId('RequestedSalaryCard-estimateIcon')).toHaveLength(
        2,
      );

      userEvent.hover(getAllByTestId('RequestedSalaryCard-estimateIcon')[0]);
      expect(await findByRole('tooltip')).toHaveTextContent(
        'We could not find an approved salary request on file, so this is our best estimate based on your current salary and 403(b) contributions in HCM. Please check your current salary in HCM to confirm it.',
      );
    });

    it('should render a dash when there is no approved salary request or HCM salary', async () => {
      const { getByRole, queryByTestId } = render(
        <TestComponent
          effectiveSalaryRequestMock={null}
          hcmUser={{ currentSalary: { grossSalaryAmount: null } }}
          hcmSpouse={{ currentSalary: { grossSalaryAmount: null } }}
        />,
      );

      await waitFor(() =>
        expect(getByRole('table')).toHaveTableStructure({
          cells: [
            ['–', '–'],
            ['$10,003.00', '$20,003.00'],
            ['$10,004.00', '$20,004.00'],
            [
              expect.stringContaining('Requested salary'),
              expect.stringContaining('Spouse requested salary'),
            ],
          ],
        }),
      );
      expect(
        queryByTestId('RequestedSalaryCard-estimateIcon'),
      ).not.toBeInTheDocument();
    });

    it('swaps the requested salary when the spouse created the request', async () => {
      const { getByRole } = render(
        <TestComponent
          effectiveSalaryRequestMock={{
            ...approvedSalaryMock,
            personNumber: hcmSpouseMock.staffInfo.personNumber,
          }}
        />,
      );

      await waitFor(
        () =>
          expect(getByRole('table')).toHaveTableStructure({
            cells: [
              ['$22,222.00', '$11,111.00'],
              ['$10,003.00', '$20,003.00'],
              ['$10,004.00', '$20,004.00'],
              // The requested salary inputs
              [
                expect.stringContaining('Requested salary'),
                expect.stringContaining('Spouse requested salary'),
              ],
            ],
          }),
        { timeout: 10000 },
      );
    });

    it('should render the effective paycheck note when payroll dates match', async () => {
      const { findByRole } = render(
        <TestComponent
          salaryRequestMock={{
            ...defaultSalaryMock,
            effectiveDate: '2026-06-01',
          }}
          payrollDates={[
            { startDate: '2026-06-01', regularProcessDate: '2026-06-10' },
          ]}
        />,
      );

      expect(await findByRole('note')).toHaveTextContent(
        'Values shown reflect the paycheck dated 6/10/2026.',
      );
    });
  });

  describe('single', () => {
    it('should render explanation message', async () => {
      const { getByTestId } = render(<TestComponent hasSpouse={false} />);

      await waitFor(() =>
        expect(getByTestId('RequestedSalaryCard-message')).toHaveTextContent(
          "Below, enter the annual salary amount you would like to request. \
This salary level includes taxes (local, state, and federal) and Minister's Housing Allowance. \
It does not include either Social Security (SECA) or 403b. They will be added in later. \
Because of IRS and Cru requirements, the lowest salary you can request is $10,003.00 (MHA + $10,002.00 - SECA). \
As you set your salary level, the amount you receive should reflect the amount of time you work in ministry.",
        ),
      );
    });

    it('should render table headers and cells with formatted currency', async () => {
      const { getByRole } = render(<TestComponent hasSpouse={false} />);

      await waitFor(
        () =>
          expect(getByRole('table')).toHaveTableStructure({
            columnHeaders: ['Category', 'John'],
            rowHeaders: [
              'Current Requested Salary',
              'Minimum Salary',
              'Maximum Allowable Salary (CAP)',
              'Requested Salary',
            ],
            cells: [
              '$11,111.00',
              '$10,003.00',
              '$10,004.00',
              // The requested salary input
              expect.stringContaining('Requested salary'),
            ],
          }),
        { timeout: 10000 },
      );
    });

    it('should render an estimate from HCM when there is no approved salary request', async () => {
      const { getByRole, getAllByTestId } = render(
        <TestComponent hasSpouse={false} effectiveSalaryRequestMock={null} />,
      );

      await waitFor(() =>
        expect(getByRole('table')).toHaveTableStructure({
          cells: [
            '$8,511Estimate - confirm in HCM',
            '$10,003.00',
            '$10,004.00',
            // The requested salary input
            expect.stringContaining('Requested salary'),
          ],
        }),
      );
      expect(getAllByTestId('RequestedSalaryCard-estimateIcon')).toHaveLength(
        1,
      );
    });
  });
});
