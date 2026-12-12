import { render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  SalaryRequestPayOption,
  SalaryRequestStatusEnum,
} from 'src/graphql/types.generated';
import { SalaryCalculatorTestWrapper } from '../SalaryCalculatorTestWrapper';
import { SalaryCalculationCard } from '../Summary/SalaryCalculationCard';
import { BackButton, SubmitButton } from './StepNavigation';

const newStaffSpouse = {
  payOptions: [SalaryRequestPayOption.Full],
  payOption: SalaryRequestPayOption.Full,
  delayedPayroll: false,
  previouslyHiredRequired: false,
  fullSalary: 42000,
  salary: 42000,
};

describe('SubmitSalaryCalculation', () => {
  // MPDX-10467: the API saves a new staff spouse's spouseSalary only at submit, and the
  // receipt reads it from the cache with no refetch
  it("shows the new staff spouse's salary the submit saved on line 10 right after submitting", async () => {
    const mutationSpy = jest.fn();
    const { findByRole, getByRole } = render(
      <SalaryCalculatorTestWrapper
        onCall={mutationSpy}
        salaryRequestMock={{
          salary: 10000,
          spouseSalary: null,
          newStaffSpouse,
        }}
        hcmSpouse={{ salaryRequestEligible: false }}
        submittedSalaryRequest={{
          id: 'salary-request-1',
          status: SalaryRequestStatusEnum.Pending,
          submittedAt: '2026-12-11T12:00:00Z',
          salary: 10000,
          spouseSalary: 42000,
          newStaffSpouse,
        }}
      >
        <BackButton />
        <SubmitButton />
        <SalaryCalculationCard />
      </SalaryCalculatorTestWrapper>,
    );

    await findByRole('columnheader', { name: 'Jane' });
    userEvent.click(getByRole('button', { name: 'Submit' }));
    userEvent.click(await findByRole('button', { name: 'Yes, Continue' }));

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('SubmitSalaryCalculation'),
    );
    // Back turns on once the submit has resolved and the step moves on. The submit modal
    // stays open here, so the page behind it is aria-hidden.
    await waitFor(() =>
      expect(getByRole('button', { name: 'Back', hidden: true })).toBeEnabled(),
    );

    const row = getByRole('row', {
      name: /10\. Requested Salary/,
      hidden: true,
    });
    const [, , spouseCell] = within(row).getAllByRole('cell', { hidden: true });
    expect(spouseCell).toHaveTextContent('$42,000.00');
  });
});
