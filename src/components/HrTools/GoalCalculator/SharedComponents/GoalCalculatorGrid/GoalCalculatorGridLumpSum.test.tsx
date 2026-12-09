import React from 'react';
import { gql, useApolloClient } from '@apollo/client';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  GoalCalculatorTestWrapper,
  goalCalculationMock,
} from '../../GoalCalculatorTestWrapper';
import { GoalCalculationQuery } from '../../Shared/GoalCalculation.generated';
import { useGoalCalculator } from '../../Shared/GoalCalculatorContext';
import { GoalCalculatorGrid } from './GoalCalculatorGrid';

type Category =
  GoalCalculationQuery['goalCalculation']['ministryFamily']['primaryBudgetCategories'][number];

// goalCalculationMock with changes to 'category-ministry', whose line items
// total $1,450
const withMinistryCategory = (
  changes: Partial<Category>,
): GoalCalculationQuery['goalCalculation'] => ({
  ...goalCalculationMock,
  ministryFamily: {
    ...goalCalculationMock.ministryFamily,
    primaryBudgetCategories:
      goalCalculationMock.ministryFamily.primaryBudgetCategories.map(
        (category) =>
          category.id === 'category-ministry'
            ? { ...category, ...changes }
            : category,
      ),
  },
});

interface TestComponentProps {
  maxTotal?: number;
  categoryIndex?: number;
}

const TestComponent: React.FC<TestComponentProps> = ({
  maxTotal,
  categoryIndex = 0,
}) => {
  const {
    goalCalculationResult: { data },
  } = useGoalCalculator();

  return data ? (
    <GoalCalculatorGrid
      maxTotal={maxTotal}
      category={
        data.goalCalculation.ministryFamily.primaryBudgetCategories[
          categoryIndex
        ]
      }
    />
  ) : null;
};

// Lowers the $60 Internet line item to $0, the way a saved edit updates the cache
const LowerInternetButton: React.FC = () => {
  const client = useApolloClient();

  return (
    <button
      onClick={() =>
        client.writeFragment({
          id: 'SubBudgetCategory:sub-1',
          fragment: gql`
            fragment LowerInternet on SubBudgetCategory {
              amount
            }
          `,
          data: { amount: 0 },
        })
      }
    >
      Lower Internet
    </button>
  );
};

// The directInput of every UpdatePrimaryBudgetCategory call
const directInputSaves = (mutationSpy: jest.Mock): Array<number | null> =>
  mutationSpy.mock.calls
    .map(([{ operation }]) => operation)
    .filter(
      (operation) => operation.operationName === 'UpdatePrimaryBudgetCategory',
    )
    .map((operation) => operation.variables.input.attributes.directInput);

// Give any mutation a chance to fire before asserting that none did
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

describe('GoalCalculatorGrid Lump Sum toggle', () => {
  it('saves nothing when Lump Sum is clicked again and no amount passes the max', async () => {
    const mutationSpy = jest.fn();
    const { findByRole, getByRole, getAllByText } = render(
      <GoalCalculatorTestWrapper
        onCall={mutationSpy}
        goalCalculation={withMinistryCategory({ directInput: 500 })}
      >
        <TestComponent maxTotal={100} />
      </GoalCalculatorTestWrapper>,
    );

    const total = await findByRole('spinbutton', { name: 'Total' });
    userEvent.click(getByRole('button', { name: 'Lump Sum' }));
    await settle();

    expect(directInputSaves(mutationSpy)).toEqual([]);
    expect(total).toHaveValue(500);
    expect(getAllByText('Total must be less than $100')).toHaveLength(1);
  });

  it('shows the toggle message as the one alert when the line item message says the same', async () => {
    const { findByRole, getByRole, getAllByText, queryByRole } = render(
      <GoalCalculatorTestWrapper>
        <TestComponent maxTotal={100} />
      </GoalCalculatorTestWrapper>,
    );

    // The $1,450 line item total is over the max before any click
    await findByRole('button', { name: 'Lump Sum' });
    expect(getAllByText('Total must be less than $100')).toHaveLength(1);
    expect(queryByRole('alert')).not.toBeInTheDocument();

    userEvent.click(getByRole('button', { name: 'Lump Sum' }));

    expect(await findByRole('alert')).toHaveTextContent(
      'Total must be less than $100',
    );
    expect(getAllByText('Total must be less than $100')).toHaveLength(1);
  });

  it('saves line items that add up to exactly the max', async () => {
    const [lineItem] =
      goalCalculationMock.ministryFamily.primaryBudgetCategories[0]
        .subBudgetCategories;
    const mutationSpy = jest.fn();
    const { findByRole, queryByText } = render(
      <GoalCalculatorTestWrapper
        onCall={mutationSpy}
        goalCalculation={withMinistryCategory({
          directInput: null,
          // Adds up to 50.00000000000001 in floating point
          subBudgetCategories: [26.35, 7.77, 15.88].map((amount, index) => ({
            ...lineItem,
            id: `sub-max-${index}`,
            amount,
          })),
        })}
      >
        <TestComponent maxTotal={50} />
      </GoalCalculatorTestWrapper>,
    );

    userEvent.click(await findByRole('button', { name: 'Lump Sum' }));

    await waitFor(() => expect(directInputSaves(mutationSpy)).toEqual([50]));
    expect(queryByText('Total must be less than $50')).not.toBeInTheDocument();
  });

  it('clears the message when the line item total drops under the max', async () => {
    const { findByRole, getByRole, queryByText } = render(
      <GoalCalculatorTestWrapper>
        <LowerInternetButton />
        <TestComponent maxTotal={50} categoryIndex={2} />
      </GoalCalculatorTestWrapper>,
    );

    userEvent.click(await findByRole('button', { name: 'Lump Sum' }));
    expect(await findByRole('alert')).toHaveTextContent(
      'Total must be less than $50',
    );

    // $100 of line items drops to $40
    userEvent.click(getByRole('button', { name: 'Lower Internet' }));

    await waitFor(() =>
      expect(
        queryByText('Total must be less than $50'),
      ).not.toBeInTheDocument(),
    );
  });

  describe('with a line item total below zero', () => {
    const [firstLineItem] =
      goalCalculationMock.ministryFamily.primaryBudgetCategories[0]
        .subBudgetCategories;
    const negativeTotal = withMinistryCategory({
      subBudgetCategories: [{ ...firstLineItem, amount: -50 }],
    });

    it('shows the positive message once, even after a second failed click', async () => {
      const mutationSpy = jest.fn();
      const { findByRole, getByRole, getAllByText } = render(
        <GoalCalculatorTestWrapper
          onCall={mutationSpy}
          goalCalculation={negativeTotal}
        >
          <TestComponent />
        </GoalCalculatorTestWrapper>,
      );

      userEvent.click(await findByRole('button', { name: 'Lump Sum' }));
      expect(await findByRole('alert')).toHaveTextContent(
        'Total must be positive',
      );

      userEvent.click(getByRole('button', { name: 'Lump Sum' }));
      await settle();

      expect(directInputSaves(mutationSpy)).toEqual([]);
      expect(getAllByText('Total must be positive')).toHaveLength(1);
      expect(getByRole('button', { name: 'Line Item' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });

    it('clears the message when Line Item is clicked', async () => {
      const mutationSpy = jest.fn();
      const { findByRole, getByRole, findByText, queryByText } = render(
        <GoalCalculatorTestWrapper
          onCall={mutationSpy}
          goalCalculation={negativeTotal}
        >
          <TestComponent />
        </GoalCalculatorTestWrapper>,
      );

      userEvent.click(await findByRole('button', { name: 'Lump Sum' }));
      expect(await findByText('Total must be positive')).toBeInTheDocument();

      userEvent.click(getByRole('button', { name: 'Line Item' }));

      await waitFor(() =>
        expect(queryByText('Total must be positive')).not.toBeInTheDocument(),
      );
      expect(directInputSaves(mutationSpy)).toEqual([null]);
    });
  });
});
