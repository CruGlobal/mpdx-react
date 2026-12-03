import React from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import {
  GoalCalculatorTestWrapper,
  goalCalculationMock,
} from 'src/components/HrTools/GoalCalculator/GoalCalculatorTestWrapper';
import { HouseholdExpensesHeader } from 'src/components/HrTools/GoalCalculator/HouseholdExpenses/HouseholdExpensesHeader';
import { GoalCalculationQuery } from 'src/components/HrTools/GoalCalculator/Shared/GoalCalculation.generated';

const mutationSpy = jest.fn();

const TestComponent: React.FC = () => (
  <GqlMockedProvider<{ GoalCalculation: GoalCalculationQuery }>
    mocks={{
      GoalCalculation: {
        goalCalculation: {
          ...goalCalculationMock,
          readOnly: false,
          householdFamily: {
            ...goalCalculationMock.householdFamily,
            directInput: null,
          },
        },
      },
    }}
    onCall={mutationSpy}
  >
    <GoalCalculatorTestWrapper noMocks>
      <HouseholdExpensesHeader />
    </GoalCalculatorTestWrapper>
  </GqlMockedProvider>
);

const openOverride = async (
  findByRole: ReturnType<typeof render>['findByRole'],
  getByRole: ReturnType<typeof render>['getByRole'],
  amount: string,
) => {
  userEvent.click(
    await findByRole('button', { name: 'Override paycheck amount' }),
  );
  const field = getByRole('spinbutton', { name: 'Total monthly budget' });
  userEvent.clear(field);
  userEvent.type(field, amount);
  return field;
};

describe('MPDX-10392 Enter on the monthly budget override', () => {
  beforeEach(() => {
    mutationSpy.mockClear();
  });

  // Criteria 1 and 2
  it('saves nothing and keeps the field open when Enter is pressed on a negative amount', async () => {
    const { findByRole, getByRole, getByText } = render(<TestComponent />);

    const field = await openOverride(findByRole, getByRole, '-100');
    userEvent.type(field, '{enter}');

    // Give any mutation a chance to fire
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(mutationSpy).not.toHaveGraphqlOperation(
      'UpdateHouseholdDirectInput',
    );
    expect(
      getByRole('spinbutton', { name: 'Total monthly budget' }),
    ).toHaveValue(-100);
    expect(getByText('Amount must be positive')).toBeInTheDocument();

    // The user can fix the amount and save it with Enter
    userEvent.clear(field);
    userEvent.type(field, '500{enter}');
    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('UpdateHouseholdDirectInput', {
        directInput: 500,
      }),
    );
  });

  // Criterion 3
  it('saves a positive amount and closes the field when Enter is pressed', async () => {
    const { findByRole, getByRole, queryByRole } = render(<TestComponent />);

    const field = await openOverride(findByRole, getByRole, '1234');
    userEvent.type(field, '{enter}');

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('UpdateHouseholdDirectInput', {
        directInput: 1234,
      }),
    );
    await waitFor(() =>
      expect(
        queryByRole('spinbutton', { name: 'Total monthly budget' }),
      ).not.toBeInTheDocument(),
    );
  });

  // Criterion 4
  it('keeps the Save button disabled for a negative amount', async () => {
    const { findByRole, getByRole } = render(<TestComponent />);

    await openOverride(findByRole, getByRole, '-100');

    expect(getByRole('button', { name: 'Save' })).toBeDisabled();
  });
});
