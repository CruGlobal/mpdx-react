import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import {
  PrimaryBudgetCategoryEnum,
  SubBudgetCategoryEnum,
} from 'src/graphql/types.generated';
import theme from 'src/theme';
import {
  constantsMock,
  goalCalculationMock,
} from '../../GoalCalculatorTestWrapper';
import { GoalCalculationQuery } from '../../Shared/GoalCalculation.generated';
import {
  GoalCalculatorProvider,
  useGoalCalculator,
} from '../../Shared/GoalCalculatorContext';
import { GoalCalculatorGrid } from './GoalCalculatorGrid';

const TestComponent: React.FC = () => {
  const {
    goalCalculationResult: { data },
  } = useGoalCalculator();

  return data ? (
    <GoalCalculatorGrid
      category={data.goalCalculation.ministryFamily.primaryBudgetCategories[0]}
    />
  ) : null;
};

interface RenderOptions {
  // The kind of table, which decides a new row's name
  categoryType?: PrimaryBudgetCategoryEnum;
  // The category the server saves a new row with. One with a category is a row
  // MPDX fills in, so its name can't be changed.
  newRowCategory?: SubBudgetCategoryEnum | null;
  onCall?: jest.Mock;
}

const renderGrid = ({
  categoryType = PrimaryBudgetCategoryEnum.MinistryAndMedicalMileage,
  newRowCategory = null,
  onCall = jest.fn(),
}: RenderOptions = {}) => {
  const [firstCategory, ...otherCategories] =
    goalCalculationMock.ministryFamily.primaryBudgetCategories;

  return render(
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
                goalCalculation: {
                  ...goalCalculationMock,
                  ministryFamily: {
                    ...goalCalculationMock.ministryFamily,
                    primaryBudgetCategories: [
                      { ...firstCategory, category: categoryType },
                      ...otherCategories,
                    ],
                  },
                },
              },
              GoalCalculatorConstants: { constant: constantsMock },
              CurrentMonthlyGoal: {
                accountList: { settings: { monthlyGoal: 6000 } },
              },
              CreateSubBudgetCategory: {
                createSubBudgetCategory: {
                  subBudgetCategory: {
                    id: 'new-row',
                    label: 'New Expense',
                    amount: 0,
                    category: newRowCategory,
                  },
                },
              },
            }}
            onCall={onCall}
          >
            <GoalCalculatorProvider>
              <TestComponent />
            </GoalCalculatorProvider>
          </GqlMockedProvider>
        </SnackbarProvider>
      </TestRouter>
    </ThemeProvider>,
  );
};

const getCell = (row: HTMLElement, field: string): HTMLElement => {
  const cell = row.querySelector<HTMLElement>(`[data-field="${field}"]`);
  if (!cell) {
    throw new Error(`No ${field} cell in the row`);
  }
  return cell;
};

describe('GoalCalculatorGrid new rows', () => {
  it.each([
    [PrimaryBudgetCategoryEnum.Housing, 'New Expense'],
    [PrimaryBudgetCategoryEnum.SpecialNeedsGoal, 'New Expense'],
    [PrimaryBudgetCategoryEnum.OutsideIncome, 'New Income'],
  ])(
    'names a new %s row "%s" while it saves and when it is sent',
    async (categoryType, label) => {
      const onCall = jest.fn();
      const { findByRole, container } = renderGrid({ categoryType, onCall });

      userEvent.click(await findByRole('button', { name: 'Add Line Item' }));

      // The placeholder row shows before the save comes back
      const placeholder =
        container.querySelector<HTMLElement>('[data-id^="temp-"]');
      expect(getCell(placeholder!, 'label')).toHaveTextContent(label);
      await waitFor(() =>
        expect(onCall).toHaveGraphqlOperation('CreateSubBudgetCategory', {
          input: {
            accountListId: 'account-list-1',
            attributes: {
              primaryBudgetCategoryId: 'category-ministry',
              label,
              amount: 0,
            },
          },
        }),
      );
    },
  );

  it("puts the cursor in the new row's name so typing renames it", async () => {
    const onCall = jest.fn();
    const { findByRole, container } = renderGrid({ onCall });

    userEvent.click(await findByRole('button', { name: 'Add Line Item' }));

    // The saved row, not the placeholder shown while it saves
    const input = await waitFor(() => {
      const row = container.querySelector<HTMLElement>('[data-id="new-row"]');
      return within(getCell(row!, 'label')).getByRole('textbox');
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(input);
      expect((input as HTMLInputElement).selectionEnd).toBe(
        'New Expense'.length,
      );
    });

    // Type with the keyboard alone, with no click into the box first. In jsdom,
    // user-event 13 types after a selection React's input made, so select
    // again here; the selection itself is checked above.
    userEvent.keyboard('{selectall}Books{enter}');

    await waitFor(() =>
      expect(onCall).toHaveGraphqlOperation('UpdateSubBudgetCategory', {
        input: {
          accountListId: 'account-list-1',
          attributes: { id: 'new-row', label: 'Books', amount: 0 },
        },
      }),
    );
  });

  it("keeps working when the saved row's name can't be changed", async () => {
    const { findByRole, container } = renderGrid({
      newRowCategory: SubBudgetCategoryEnum.PersonalMisc,
    });

    userEvent.click(await findByRole('button', { name: 'Add Line Item' }));

    await waitFor(() =>
      expect(
        container.querySelector('[data-id="new-row"]'),
      ).toBeInTheDocument(),
    );
    await new Promise((resolve) => setTimeout(resolve, 50));

    const row = container.querySelector<HTMLElement>('[data-id="new-row"]')!;
    expect(within(row).queryByRole('textbox')).not.toBeInTheDocument();
    expect(
      await findByRole('button', { name: 'Add Line Item' }),
    ).toBeInTheDocument();
  });

  it('saves the open box and opens the clicked one when moving between boxes', async () => {
    const onCall = jest.fn();
    const { findByRole } = renderGrid({ onCall });
    const row = await findByRole('row', { name: /Other Ministry/ });

    userEvent.click(within(getCell(row, 'label')).getByText('Other Ministry'));
    const labelInput = await within(getCell(row, 'label')).findByRole(
      'textbox',
    );
    userEvent.clear(labelInput);
    userEvent.type(labelInput, 'Books');

    userEvent.click(getCell(row, 'amount'));

    await waitFor(() =>
      expect(onCall).toHaveGraphqlOperation('UpdateSubBudgetCategory', {
        input: {
          accountListId: 'account-list-1',
          attributes: { id: 'other-ministry', label: 'Books', amount: 1000 },
        },
      }),
    );
    expect(
      await within(getCell(row, 'amount')).findByRole('spinbutton'),
    ).toBeInTheDocument();
    expect(within(getCell(row, 'label')).queryByRole('textbox')).toBeNull();
  });
});
