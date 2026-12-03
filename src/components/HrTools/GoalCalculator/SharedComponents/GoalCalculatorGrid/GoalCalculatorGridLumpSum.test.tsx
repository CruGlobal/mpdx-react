import React from 'react';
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
}

const TestComponent: React.FC<TestComponentProps> = ({ maxTotal }) => {
  const {
    goalCalculationResult: { data },
  } = useGoalCalculator();

  return data ? (
    <GoalCalculatorGrid
      maxTotal={maxTotal}
      category={data.goalCalculation.ministryFamily.primaryBudgetCategories[0]}
    />
  ) : null;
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

  describe('with a line item total below zero', () => {
    const [firstLineItem] =
      goalCalculationMock.ministryFamily.primaryBudgetCategories[0]
        .subBudgetCategories;
    const negativeTotal = withMinistryCategory({
      subBudgetCategories: [{ ...firstLineItem, amount: -50 }],
    });

    it('shows the positive message once, even after a second failed click', async () => {
      const mutationSpy = jest.fn();
      const { findByRole, getByRole, findByText, getAllByText } = render(
        <GoalCalculatorTestWrapper
          onCall={mutationSpy}
          goalCalculation={negativeTotal}
        >
          <TestComponent />
        </GoalCalculatorTestWrapper>,
      );

      userEvent.click(await findByRole('button', { name: 'Lump Sum' }));
      expect(await findByText('Total must be positive')).toBeInTheDocument();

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
