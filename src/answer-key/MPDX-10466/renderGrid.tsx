import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { render } from '@testing-library/react';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import {
  constantsMock,
  goalCalculationMock,
} from 'src/components/HrTools/GoalCalculator/GoalCalculatorTestWrapper';
import { GoalCalculationQuery } from 'src/components/HrTools/GoalCalculator/Shared/GoalCalculation.generated';
import {
  GoalCalculatorProvider,
  useGoalCalculator,
} from 'src/components/HrTools/GoalCalculator/Shared/GoalCalculatorContext';
import { GoalCalculatorGrid } from 'src/components/HrTools/GoalCalculator/SharedComponents/GoalCalculatorGrid/GoalCalculatorGrid';
import theme from 'src/theme';

// The id the server gives a new line item
export const newRowId = 'new-row-1';

export interface GridOptions {
  // ministryFamily index 0 is Ministry & Medical Mileage (Compass Room $450,
  // which MPDX filled in, and Other Ministry $1,000, which the user added).
  // Index 2 is Internet & Mobile (Internet $60 and Phone/Mobile $40, both
  // filled in by MPDX). specialFamily index 0 is Outside Income and index 1 is
  // Special Needs Goal.
  family?: 'ministryFamily' | 'specialFamily';
  index?: number;
  readOnly?: boolean;
  // The name the server saves a new line item with
  newRowLabel?: string;
  onCall?: jest.Mock;
}

type Family = 'ministryFamily' | 'specialFamily';

const Grid: React.FC<{ family: Family; index: number }> = ({
  family,
  index,
}) => {
  const {
    goalCalculationResult: { data },
  } = useGoalCalculator();

  return data ? (
    <GoalCalculatorGrid
      category={data.goalCalculation[family].primaryBudgetCategories[index]}
    />
  ) : null;
};

// Every table starts in Line Item mode, so the special family's tables (Lump
// Sum in the shared mock) show their rows
const goalCalculation = {
  ...goalCalculationMock,
  specialFamily: {
    ...goalCalculationMock.specialFamily,
    primaryBudgetCategories:
      goalCalculationMock.specialFamily.primaryBudgetCategories.map(
        (category) => ({ ...category, directInput: null }),
      ),
  },
};

interface SubBudgetCategoryInput {
  input: {
    attributes: { id: string; label: string; amount: number };
  };
}

export const renderGrid = ({
  family = 'ministryFamily',
  index = 0,
  readOnly = false,
  newRowLabel = 'New Expense',
  onCall = jest.fn(),
}: GridOptions = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <TestRouter
        router={{
          query: {
            accountListId: 'account-list-1',
            goalCalculationId: 'goal-calculation-1',
          },
        }}
      >
        <SnackbarProvider>
          <GqlMockedProvider<{ GoalCalculation: GoalCalculationQuery }>
            mocks={{
              GoalCalculation: {
                goalCalculation: { ...goalCalculation, readOnly },
              },
              GoalCalculatorConstants: { constant: constantsMock },
              CurrentMonthlyGoal: {
                accountList: { settings: { monthlyGoal: 6000 } },
              },
              CreateSubBudgetCategory: {
                createSubBudgetCategory: {
                  subBudgetCategory: {
                    id: newRowId,
                    label: newRowLabel,
                    amount: 0,
                    category: null,
                  },
                },
              },
              // The server saves what was sent
              UpdateSubBudgetCategory: {
                updateSubBudgetCategory: (
                  _root: unknown,
                  { input }: SubBudgetCategoryInput,
                ) => ({ subBudgetCategory: input.attributes }),
              },
            }}
            onCall={onCall}
          >
            <GoalCalculatorProvider>
              <Grid family={family} index={index} />
            </GoalCalculatorProvider>
          </GqlMockedProvider>
        </SnackbarProvider>
      </TestRouter>
    </ThemeProvider>,
  );

// One column's cell in a row
export const getCell = (
  row: HTMLElement,
  field: 'label' | 'amount' | 'actions',
): HTMLElement => {
  const cell = row.querySelector<HTMLElement>(`[data-field="${field}"]`);
  if (!cell) {
    throw new Error(`No ${field} cell in the row`);
  }
  return cell;
};
