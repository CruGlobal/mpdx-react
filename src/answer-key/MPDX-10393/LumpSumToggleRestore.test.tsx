import React, { useState } from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import {
  GoalCalculatorTestWrapper,
  constantsMock,
  goalCalculationMock,
} from 'src/components/HrTools/GoalCalculator/GoalCalculatorTestWrapper';
import { GoalCalculationQuery } from 'src/components/HrTools/GoalCalculator/Shared/GoalCalculation.generated';
import { useGoalCalculator } from 'src/components/HrTools/GoalCalculator/Shared/GoalCalculatorContext';
import { GoalCalculatorGrid } from 'src/components/HrTools/GoalCalculator/SharedComponents/GoalCalculatorGrid/GoalCalculatorGrid';

// In goalCalculationMock's ministry family, 'category-ministry' has line items
// totaling $1,450 and 'category-1' has line items totaling $100.
const ministryId = 'category-ministry';
const utilitiesId = 'category-1';

const withDirectInput = (
  categoryId: string,
  directInput: number | null,
): GoalCalculationQuery['goalCalculation'] => ({
  ...goalCalculationMock,
  ministryFamily: {
    ...goalCalculationMock.ministryFamily,
    primaryBudgetCategories:
      goalCalculationMock.ministryFamily.primaryBudgetCategories.map(
        (category) =>
          category.id === categoryId ? { ...category, directInput } : category,
      ),
  },
});

interface GridProps {
  categoryId: string;
  maxTotal?: number;
  /** Shows a "Raise max" button that changes the max to this amount */
  raisedMaxTotal?: number;
}

const Grid: React.FC<GridProps> = ({
  categoryId,
  maxTotal: initialMaxTotal,
  raisedMaxTotal,
}) => {
  // Kept in state so the max can change without remounting the provider,
  // which would load the goal again in a fresh cache
  const [maxTotal, setMaxTotal] = useState(initialMaxTotal);
  const {
    goalCalculationResult: { data },
  } = useGoalCalculator();
  const category =
    data?.goalCalculation.ministryFamily.primaryBudgetCategories.find(
      (category) => category.id === categoryId,
    );

  return category ? (
    <>
      <GoalCalculatorGrid maxTotal={maxTotal} category={category} />
      {raisedMaxTotal !== undefined && (
        <button onClick={() => setMaxTotal(raisedMaxTotal)}>Raise max</button>
      )}
    </>
  ) : null;
};

interface TestComponentProps extends GridProps {
  mutationSpy: jest.Mock;
  goalCalculation?: GoalCalculationQuery['goalCalculation'];
}

// The server echoes back the lump sum it saved, like the real API
const TestComponent: React.FC<TestComponentProps> = ({
  mutationSpy,
  goalCalculation = goalCalculationMock,
  ...gridProps
}) => (
  <GqlMockedProvider
    mocks={{
      GoalCalculation: { goalCalculation },
      GoalCalculatorConstants: { constant: constantsMock },
      UpdatePrimaryBudgetCategory: {
        updatePrimaryBudgetCategory: (
          _root: unknown,
          {
            input: { attributes },
          }: {
            input: { attributes: { id: string; directInput: number | null } };
          },
        ) => ({
          primaryBudgetCategory: {
            id: attributes.id,
            directInput: attributes.directInput,
          },
        }),
      },
    }}
    onCall={mutationSpy}
  >
    <GoalCalculatorTestWrapper noMocks>
      <Grid {...gridProps} />
    </GoalCalculatorTestWrapper>
  </GqlMockedProvider>
);

const directInputSaves = (mutationSpy: jest.Mock): Array<number | null> =>
  mutationSpy.mock.calls
    .map(([{ operation }]) => operation)
    .filter(
      (operation) => operation.operationName === 'UpdatePrimaryBudgetCategory',
    )
    .map((operation) => operation.variables.input.attributes.directInput);

// Give any mutation a chance to fire before asserting that none did
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

describe('MPDX-10393 switching back to Lump Sum restores the amount', () => {
  // Criterion 1
  it('restores the lump sum typed after the page loaded', async () => {
    const mutationSpy = jest.fn();
    const { findByRole, getByRole } = render(
      <TestComponent
        mutationSpy={mutationSpy}
        goalCalculation={withDirectInput(ministryId, 500)}
        categoryId={ministryId}
      />,
    );

    const total = await findByRole('spinbutton', { name: 'Total' });
    expect(total).toHaveValue(500);
    userEvent.clear(total);
    userEvent.type(total, '800');
    total.blur();
    await waitFor(() => expect(directInputSaves(mutationSpy)).toContain(800));

    userEvent.click(getByRole('button', { name: 'Line Item' }));
    await waitFor(() => expect(directInputSaves(mutationSpy)).toContain(null));

    mutationSpy.mockClear();
    userEvent.click(getByRole('button', { name: 'Lump Sum' }));

    await waitFor(() => expect(directInputSaves(mutationSpy)).toEqual([800]));
    expect(await findByRole('spinbutton', { name: 'Total' })).toHaveValue(800);
  });

  // Criterion 2
  it('restores a saved lump sum of 0 instead of the line item total', async () => {
    const mutationSpy = jest.fn();
    const { findByRole, getByRole } = render(
      <TestComponent
        mutationSpy={mutationSpy}
        goalCalculation={withDirectInput(ministryId, 0)}
        categoryId={ministryId}
      />,
    );

    expect(await findByRole('spinbutton', { name: 'Total' })).toHaveValue(0);

    userEvent.click(getByRole('button', { name: 'Line Item' }));
    await waitFor(() => expect(directInputSaves(mutationSpy)).toContain(null));

    mutationSpy.mockClear();
    userEvent.click(getByRole('button', { name: 'Lump Sum' }));

    await waitFor(() => expect(directInputSaves(mutationSpy)).toEqual([0]));
    expect(await findByRole('spinbutton', { name: 'Total' })).toHaveValue(0);
  });

  // Criterion 3
  it('uses the line item total when there was never a lump sum', async () => {
    const mutationSpy = jest.fn();
    const { findByRole } = render(
      <TestComponent mutationSpy={mutationSpy} categoryId={ministryId} />,
    );

    userEvent.click(await findByRole('button', { name: 'Lump Sum' }));

    await waitFor(() => expect(directInputSaves(mutationSpy)).toEqual([1450]));
  });

  // Criterion 1: an amount that failed the field's check is not restored
  it('restores the last saved lump sum, not an invalid one that was typed', async () => {
    const mutationSpy = jest.fn();
    const { findByRole, getByRole } = render(
      <TestComponent
        mutationSpy={mutationSpy}
        goalCalculation={withDirectInput(utilitiesId, 50)}
        categoryId={utilitiesId}
        maxTotal={200}
      />,
    );

    const total = await findByRole('spinbutton', { name: 'Total' });
    userEvent.clear(total);
    userEvent.type(total, '300');
    total.blur();
    await settle();
    expect(directInputSaves(mutationSpy)).toEqual([]);

    userEvent.click(getByRole('button', { name: 'Line Item' }));
    await waitFor(() => expect(directInputSaves(mutationSpy)).toEqual([null]));

    mutationSpy.mockClear();
    userEvent.click(getByRole('button', { name: 'Lump Sum' }));

    await waitFor(() => expect(directInputSaves(mutationSpy)).toEqual([50]));
  });

  // Criterion 9
  it('still saves null when switching to Line Item', async () => {
    const mutationSpy = jest.fn();
    const { findByRole, getByRole } = render(
      <TestComponent
        mutationSpy={mutationSpy}
        goalCalculation={withDirectInput(ministryId, 500)}
        categoryId={ministryId}
      />,
    );

    await findByRole('spinbutton', { name: 'Total' });
    userEvent.click(getByRole('button', { name: 'Line Item' }));

    await waitFor(() => expect(directInputSaves(mutationSpy)).toEqual([null]));
  });
});
