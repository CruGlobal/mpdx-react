import React from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import {
  GoalCalculatorTestWrapper,
  goalCalculationMock,
} from '../GoalCalculatorTestWrapper';
import { GoalCalculationQuery } from '../Shared/GoalCalculation.generated';
import { HouseholdExpensesHeader } from './HouseholdExpensesHeader';

const accountListId = 'account-list-1';
const mutationSpy = jest.fn();

type TestComponentProps = {
  directInputNull?: boolean;
  readOnly?: boolean;
  mutationFails?: boolean;
};

const TestComponent: React.FC<TestComponentProps> = ({
  directInputNull = false,
  readOnly = false,
  mutationFails = false,
}) => (
  <GqlMockedProvider<{ GoalCalculation: GoalCalculationQuery }>
    mocks={{
      ...(mutationFails
        ? {
            UpdateHouseholdDirectInput: {
              updateBudgetFamily: () => {
                throw new GraphQLError('Server error');
              },
            },
          }
        : {}),
      GoalCalculation: {
        goalCalculation: {
          ...goalCalculationMock,
          readOnly,
          ...(directInputNull
            ? {
                householdFamily: {
                  ...goalCalculationMock.householdFamily,
                  directInput: null,
                },
              }
            : {}),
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

describe('HouseholdExpensesHeader', () => {
  describe('budgeted card', () => {
    it('should render loading state', async () => {
      const { queryByText, queryByRole } = render(<TestComponent />);

      expect(queryByText('$5,000')).not.toBeInTheDocument();
      expect(
        queryByRole('button', { name: 'Override paycheck amount' }),
      ).not.toBeInTheDocument();
      expect(
        queryByRole('button', { name: 'Use paycheck amount' }),
      ).not.toBeInTheDocument();
    });

    it('should render paycheck amount when direct input is null', async () => {
      const { findByText } = render(<TestComponent directInputNull />);

      expect(await findByText('$10,000')).toBeInTheDocument();
    });

    it('should render direct input total when it is set', async () => {
      const { findByText } = render(<TestComponent />);

      expect(await findByText('$5,500')).toBeInTheDocument();
    });

    it('use paycheck amount should update total', async () => {
      const { findByRole, getByText } = render(<TestComponent />);

      userEvent.click(
        await findByRole('button', { name: 'Use paycheck amount' }),
      );

      expect(getByText('$10,000')).toBeInTheDocument();
      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation(
          'UpdateHouseholdDirectInput',
          {
            accountListId,
            id: 'household-family',
            directInput: null,
          },
        ),
      );
    });

    it('should allow editing direct input when it is set', async () => {
      const { getByRole, findByText } = render(<TestComponent />);

      expect(await findByText('$5,500')).toBeInTheDocument();
      userEvent.click(getByRole('button', { name: 'Edit monthly budget' }));
      expect(
        getByRole('spinbutton', {
          name: 'Total monthly budget',
        }),
      ).toHaveValue(5500);
    });

    it('override paycheck amount should update total', async () => {
      const { findByRole, getByRole, getByText } = render(
        <TestComponent directInputNull />,
      );

      userEvent.click(
        await findByRole('button', { name: 'Override paycheck amount' }),
      );

      const directInputTextfield = getByRole('spinbutton', {
        name: 'Total monthly budget',
      });
      userEvent.clear(directInputTextfield);
      userEvent.type(directInputTextfield, '1234');
      userEvent.click(getByRole('button', { name: 'Save' }));

      expect(getByText('$1,234')).toBeInTheDocument();
      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation(
          'UpdateHouseholdDirectInput',
          {
            accountListId,
            id: 'household-family',
            directInput: 1234,
          },
        ),
      );
    });

    it('override should validate that amount is not negative', async () => {
      const { findByRole, getByRole, getByText } = render(
        <TestComponent directInputNull />,
      );

      userEvent.click(
        await findByRole('button', { name: 'Override paycheck amount' }),
      );

      const directInputTextfield = getByRole('spinbutton', {
        name: 'Total monthly budget',
      });
      userEvent.clear(directInputTextfield);
      userEvent.type(directInputTextfield, '-1');
      expect(getByRole('button', { name: 'Save' })).toBeDisabled();
      expect(getByText('Amount must be positive')).toBeInTheDocument();
    });

    it('enter should not save a negative override', async () => {
      const { findByRole, getByRole, getByText } = render(
        <TestComponent directInputNull />,
      );

      userEvent.click(
        await findByRole('button', { name: 'Override paycheck amount' }),
      );

      const directInputTextfield = getByRole('spinbutton', {
        name: 'Total monthly budget',
      });
      userEvent.clear(directInputTextfield);
      userEvent.type(directInputTextfield, '-1{enter}');

      // Give a mutation a chance to fire
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(mutationSpy).not.toHaveGraphqlOperation(
        'UpdateHouseholdDirectInput',
      );
      expect(directInputTextfield).toBeInTheDocument();
      expect(directInputTextfield).toHaveValue(-1);
      expect(getByText('Amount must be positive')).toBeInTheDocument();
    });

    it('enter should save an edited amount once a negative one is fixed', async () => {
      const { findByRole, getByRole, findByText, queryByRole } = render(
        <TestComponent />,
      );

      userEvent.click(
        await findByRole('button', { name: 'Edit monthly budget' }),
      );

      const directInputTextfield = getByRole('spinbutton', {
        name: 'Total monthly budget',
      });
      userEvent.clear(directInputTextfield);
      userEvent.type(directInputTextfield, '-1{enter}');
      userEvent.clear(directInputTextfield);
      userEvent.type(directInputTextfield, '2500{enter}');

      expect(await findByText('$2,500')).toBeInTheDocument();
      expect(
        queryByRole('spinbutton', { name: 'Total monthly budget' }),
      ).not.toBeInTheDocument();
      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation(
          'UpdateHouseholdDirectInput',
          {
            accountListId,
            id: 'household-family',
            directInput: 2500,
          },
        ),
      );
      expect(mutationSpy).not.toHaveGraphqlOperation(
        'UpdateHouseholdDirectInput',
        { directInput: -1 },
      );
    });

    it('cancel should abort setting override', async () => {
      const { findByRole, getByRole, getByText, queryByRole } = render(
        <TestComponent directInputNull />,
      );

      userEvent.click(
        await findByRole('button', { name: 'Override paycheck amount' }),
      );

      const directInputTextfield = getByRole('spinbutton', {
        name: 'Total monthly budget',
      });
      userEvent.clear(directInputTextfield);
      userEvent.type(directInputTextfield, '1234');
      userEvent.click(getByRole('button', { name: 'Cancel' }));

      expect(
        queryByRole('button', { name: 'Use paycheck amount' }),
      ).not.toBeInTheDocument();
      expect(getByText('$10,000')).toBeInTheDocument();
    });

    it('use categories total should update total', async () => {
      const { findByRole, getByText } = render(<TestComponent />);

      userEvent.click(
        await findByRole('button', { name: 'Use categories total' }),
      );

      expect(getByText('$5,000')).toBeInTheDocument();
      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation(
          'UpdateHouseholdDirectInput',
          {
            accountListId,
            id: 'household-family',
            directInput: 5000,
          },
        ),
      );
    });

    // Jest fails the test if the rejected mutation is left unhandled
    it('should not leave an unhandled rejection when the update fails', async () => {
      const { findByRole } = render(<TestComponent mutationFails />);

      userEvent.click(
        await findByRole('button', { name: 'Use paycheck amount' }),
      );

      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation(
          'UpdateHouseholdDirectInput',
        ),
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  });

  describe('read-only goal', () => {
    it('should hide the edit button and action buttons when direct input is set', async () => {
      const { findByText, queryByRole } = render(<TestComponent readOnly />);

      expect(await findByText('$5,500')).toBeInTheDocument();
      expect(
        queryByRole('button', { name: 'Edit monthly budget' }),
      ).not.toBeInTheDocument();
      expect(
        queryByRole('button', { name: 'Use paycheck amount' }),
      ).not.toBeInTheDocument();
      expect(
        queryByRole('button', { name: 'Use categories total' }),
      ).not.toBeInTheDocument();
    });

    it('should hide the action buttons when direct input is null', async () => {
      const { findByText, queryByRole } = render(
        <TestComponent readOnly directInputNull />,
      );

      expect(await findByText('$10,000')).toBeInTheDocument();
      expect(
        queryByRole('button', { name: 'Override paycheck amount' }),
      ).not.toBeInTheDocument();
      expect(
        queryByRole('button', { name: 'Use categories total' }),
      ).not.toBeInTheDocument();
    });

    it('should still show the left to allocate toggle', async () => {
      const { findByText, getByRole } = render(<TestComponent readOnly />);

      expect(await findByText('9%')).toBeInTheDocument();
      userEvent.click(getByRole('button', { name: 'Switch to amount' }));
      expect(await findByText('$500')).toBeInTheDocument();
    });
  });

  describe('left to allocate card', () => {
    it('should display the amount left to allocate', async () => {
      const { findByText, getByRole, getByText } = render(<TestComponent />);

      expect(await findByText('9%')).toBeInTheDocument();

      userEvent.click(getByRole('button', { name: 'Switch to amount' }));

      expect(getByText('$500')).toBeInTheDocument();

      userEvent.click(getByRole('button', { name: 'Switch to percentage' }));

      expect(getByText('9%')).toBeInTheDocument();
    });
  });
});
