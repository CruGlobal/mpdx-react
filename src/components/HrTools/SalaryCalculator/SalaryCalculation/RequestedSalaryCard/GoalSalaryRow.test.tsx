import React from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AutosaveForm } from 'src/components/Shared/Autosave/AutosaveForm';
import {
  HcmLoaded,
  SalaryCalculatorTestWrapper,
  SalaryCalculatorTestWrapperProps,
} from '../../SalaryCalculatorTestWrapper';
import { goalSalaryCalculations, makeGoal } from '../../Shared/goalSalaryMock';
import { useGoalSalary } from '../../Shared/useGoalSalary';
import { RequestedSalaryCard } from './RequestedSalaryCard';

/** Renders once the MPD Goals load, so tests can check the row after that */
const GoalsLoaded: React.FC = () =>
  useGoalSalary(null, null).loading ? null : <span>Goals loaded</span>;

const TestComponent: React.FC<SalaryCalculatorTestWrapperProps> = (props) => (
  <SalaryCalculatorTestWrapper
    salaryRequestMock={{
      calculations: goalSalaryCalculations,
      spouseCalculations: goalSalaryCalculations,
    }}
    {...props}
  >
    <HcmLoaded />
    <GoalsLoaded />
    <AutosaveForm>
      <RequestedSalaryCard />
    </AutosaveForm>
  </SalaryCalculatorTestWrapper>
);

jest.setTimeout(15000);

describe('GoalSalaryRow', () => {
  it("shows each person's salary from their MPD Goal", async () => {
    const { findByRole } = render(<TestComponent goals={[makeGoal('1')]} />);

    const row = await findByRole(
      'row',
      { name: /MPD Goal Salary/ },
      { timeout: 10000 },
    );
    expect(row).toHaveTextContent('From your goal: Goal 1');
    expect(row).toHaveTextContent('$36,000.00');
    expect(row).toHaveTextContent('$18,000.00');
  });

  it('fills the requested salaries from the goal', async () => {
    const mutationSpy = jest.fn();
    const { findByRole } = render(
      <TestComponent goals={[makeGoal('1')]} onCall={mutationSpy} />,
    );

    userEvent.click(
      await findByRole(
        'button',
        { name: 'Use Goal Salary' },
        { timeout: 10000 },
      ),
    );

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('UpdateSalaryCalculation', {
        input: {
          attributes: {
            id: 'salary-request-1',
            salary: 36000,
            spouseSalary: 18000,
          },
        },
      }),
    );
  });

  it('is hidden without an MPD Goal', async () => {
    const { findByText, queryByRole } = render(<TestComponent />);

    expect(
      await findByText('HCM loaded', {}, { timeout: 10000 }),
    ).toBeInTheDocument();
    expect(
      await findByText('Goals loaded', {}, { timeout: 10000 }),
    ).toBeInTheDocument();
    expect(
      queryByRole('row', { name: /MPD Goal Salary/ }),
    ).not.toBeInTheDocument();
  });
});
