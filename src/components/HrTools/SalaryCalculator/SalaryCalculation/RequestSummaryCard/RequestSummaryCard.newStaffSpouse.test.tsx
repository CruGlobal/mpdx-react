import { render, within } from '@testing-library/react';
import { merge } from 'lodash';
import { DeepPartial } from 'ts-essentials';
import {
  SalaryRequestPayOption,
  SalaryRequestStatusEnum,
} from 'src/graphql/types.generated';
import { SalaryCalculationQuery } from '../../SalaryCalculatorContext/SalaryCalculation.generated';
import {
  SalaryCalculatorTestWrapper,
  SalaryCalculatorTestWrapperProps,
} from '../../SalaryCalculatorTestWrapper';
import { RequestSummaryCard } from './RequestSummaryCard';

const newStaffSpouse = {
  payOptions: [SalaryRequestPayOption.Full],
  payOption: SalaryRequestPayOption.Full,
  delayedPayroll: false,
  previouslyHiredRequired: false,
  fullSalary: 42000,
  salary: 42000,
};

// Only the requested salaries fill the distribution bar, against a $104,000 combined cap
const emptyCalcs = {
  requestedSeca: 0,
  contributing403bAmount: 0,
  ytdAsrAmount: 0,
  unpaidAsrAmount: 0,
  effectiveCap: 52000,
};

const defaultSalaryMock: DeepPartial<SalaryCalculationQuery['salaryRequest']> =
  {
    salary: 10000,
    calculations: { ...emptyCalcs, combinedCap: 104000 },
    spouseCalculations: emptyCalcs,
  };

const TestComponent: React.FC<SalaryCalculatorTestWrapperProps> = (props) => (
  <SalaryCalculatorTestWrapper
    {...props}
    salaryRequestMock={merge({}, defaultSalaryMock, props.salaryRequestMock)}
  >
    <RequestSummaryCard />
  </SalaryCalculatorTestWrapper>
);

const contactHrNote = /HCM has no SECA status on file for Jane/;

const requestedSalaryCells = (row: HTMLElement) =>
  within(row)
    .getAllByRole('cell')
    .map((cell) => cell.textContent);

describe('RequestSummaryCard', () => {
  describe('with a new staff spouse', () => {
    it("shows the spouse's pay choice salary, which the request does not hold until submit", async () => {
      const { findByRole, getByRole } = render(
        <TestComponent
          salaryRequestMock={{ spouseSalary: null, newStaffSpouse }}
          hcmSpouse={{ salaryRequestEligible: false }}
        />,
      );

      await findByRole('columnheader', { name: 'Jane' });
      const row = getByRole('row', {
        name: /Requested Salary \(includes MHA\)/,
      });
      expect(requestedSalaryCells(row)).toEqual(['$10,000.00', '$42,000.00']);
    });

    it("includes the spouse's pay choice salary in the combined salary", async () => {
      const { findByRole, getByTestId } = render(
        <TestComponent
          salaryRequestMock={{ spouseSalary: null, newStaffSpouse }}
          hcmSpouse={{ salaryRequestEligible: false }}
        />,
      );

      await findByRole('columnheader', { name: 'Jane' });
      // ($10,000 + $42,000) / $104,000
      expect(getByTestId('Distribution').children[0]).toHaveStyle('width: 50%');
    });

    it('leaves out a spouse on Delayed Payroll', async () => {
      const { findByRole, getByRole, getByTestId, queryByRole } = render(
        <TestComponent
          salaryRequestMock={{
            salary: 26000,
            spouseSalary: null,
            newStaffSpouse: { ...newStaffSpouse, delayedPayroll: true },
          }}
          hcmSpouse={{ salaryRequestEligible: false }}
        />,
      );

      // HCM, which holds the spouse, has loaded once the user's column shows
      await findByRole('columnheader', { name: 'John' });
      const row = getByRole('row', {
        name: /Requested Salary \(includes MHA\)/,
      });
      expect(requestedSalaryCells(row)).toEqual(['$26,000.00']);
      expect(
        queryByRole('columnheader', { name: 'Jane' }),
      ).not.toBeInTheDocument();
      // $26,000 / $104,000
      expect(getByTestId('Distribution').children[0]).toHaveStyle('width: 25%');
    });
    it('shows the salary saved at submit once the request is sent', async () => {
      const { findByRole, getByRole } = render(
        <TestComponent
          salaryRequestMock={{
            status: SalaryRequestStatusEnum.Pending,
            spouseSalary: 40000,
            newStaffSpouse,
          }}
          hcmSpouse={{ salaryRequestEligible: false }}
        />,
      );

      await findByRole('columnheader', { name: 'Jane' });
      const row = getByRole('row', {
        name: /Requested Salary \(includes MHA\)/,
      });
      expect(requestedSalaryCells(row)).toEqual(['$10,000.00', '$40,000.00']);
    });

    describe('SECA note', () => {
      const renderWithSecaFraction = (secaEstimatedFraction: number) =>
        render(
          <TestComponent
            salaryRequestMock={{
              newStaffSpouse,
              spouseCalculations: { secaEstimatedFraction, requestedSeca: 0 },
            }}
            hcmSpouse={{
              salaryRequestEligible: false,
              staffInfo: { secaStatus: null },
            }}
          />,
        );

      it("takes SECA from the spouse's goal, not HCM, when the goal has SECA", async () => {
        const { findByRole, queryByText } = renderWithSecaFraction(0.0765);

        await findByRole('columnheader', { name: 'Jane' });
        expect(queryByText(contactHrNote)).not.toBeInTheDocument();
        expect(queryByText(/opted out of SECA/)).not.toBeInTheDocument();
      });

      it("says the spouse opted out when the spouse's goal has no SECA", async () => {
        const { findByRole, getByText, queryByText } =
          renderWithSecaFraction(0);

        await findByRole('columnheader', { name: 'Jane' });
        expect(getByText('Jane has opted out of SECA')).toBeInTheDocument();
        expect(queryByText(contactHrNote)).not.toBeInTheDocument();
      });
    });
  });

  describe('with a spouse who is not new staff', () => {
    it("shows the request's spouse salary and includes it in the combined salary", async () => {
      const { findByRole, getByRole, getByTestId } = render(
        <TestComponent salaryRequestMock={{ spouseSalary: 16000 }} />,
      );

      await findByRole('columnheader', { name: 'Jane' });
      const row = getByRole('row', {
        name: /Requested Salary \(includes MHA\)/,
      });
      expect(requestedSalaryCells(row)).toEqual(['$10,000.00', '$16,000.00']);
      // ($10,000 + $16,000) / $104,000
      expect(getByTestId('Distribution').children[0]).toHaveStyle('width: 25%');
    });

    it('still sends the spouse to HR when HCM has no SECA status on file', async () => {
      const { findByRole, getByText } = render(
        <TestComponent
          salaryRequestMock={{
            spouseSalary: 16000,
            spouseCalculations: { requestedSeca: 0 },
          }}
          hcmSpouse={{ staffInfo: { secaStatus: null } }}
        />,
      );

      await findByRole('columnheader', { name: 'Jane' });
      expect(getByText(contactHrNote)).toBeInTheDocument();
    });
  });
});
