import React from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import {
  GoalCalculatorTestWrapper,
  constantsMock,
  goalCalculationMock,
} from 'src/components/HrTools/GoalCalculator/GoalCalculatorTestWrapper';
import { useGoalCalculator } from 'src/components/HrTools/GoalCalculator/Shared/GoalCalculatorContext';
import {
  GoalCalculationUpdateInput,
  MpdGoalBenefitsConstantPlanEnum,
  MpdGoalBenefitsConstantSizeEnum,
} from 'src/graphql/types.generated';
import { InformationCategory } from '../InformationCategory';

const mutationSpy = jest.fn();

type ConstantsState = 'loaded' | 'loading' | 'unavailable';

const constantsFor = (state: ConstantsState) => {
  if (state === 'loading') {
    // The constants query never answers, so they stay loading
    return () => new Promise(() => {});
  }
  if (state === 'unavailable') {
    // No constants are seeded for the year
    return { ...constantsMock, mpdGoalBenefitsConstants: [] };
  }
  return constantsMock;
};

// Shows the plan the goal holds right now
const SavedPlan: React.FC = () => {
  const {
    goalCalculationResult: { data },
  } = useGoalCalculator();
  return (
    <div data-testid="saved-plan">
      {data ? (data.goalCalculation.benefitsPlan ?? 'none') : 'loading'}
    </div>
  );
};

interface TestComponentProps {
  constants?: ConstantsState;
  resetFails?: boolean;
}

const TestComponent: React.FC<TestComponentProps> = ({
  constants = 'loaded',
  resetFails = false,
}) => {
  // The server's copy of the goal. Married with no children only offers the
  // Base plan, so Select doesn't fit.
  const saved = {
    ...goalCalculationMock,
    familySize: MpdGoalBenefitsConstantSizeEnum.MarriedNoChildren,
    benefitsPlan: MpdGoalBenefitsConstantPlanEnum.Select,
    geographicLocation: null,
    secaExempt: false,
  };

  return (
    <GqlMockedProvider
      mocks={{
        GoalCalculation: { goalCalculation: saved },
        GoalCalculatorConstants: { constant: constantsFor(constants) },
        GetUser: { user: { avatar: 'avatar.jpg' } },
        UpdateGoalCalculation: {
          updateGoalCalculation: (
            _root: unknown,
            {
              input: { attributes },
            }: { input: { attributes: GoalCalculationUpdateInput } },
          ) => {
            if (resetFails && attributes.benefitsPlan === null) {
              throw new GraphQLError('Server error');
            }
            Object.assign(saved, attributes);
            return { goalCalculation: { ...saved } };
          },
        },
      }}
      onCall={mutationSpy}
    >
      <GoalCalculatorTestWrapper noMocks>
        <InformationCategory />
        <SavedPlan />
      </GoalCalculatorTestWrapper>
    </GqlMockedProvider>
  );
};

const resetCalls = () =>
  mutationSpy.mock.calls.filter(
    ([{ operation }]) =>
      operation.operationName === 'UpdateGoalCalculation' &&
      operation.variables.input.attributes.benefitsPlan === null,
  );

// Give a reset time to start if the component is going to start one
const settle = () => new Promise((resolve) => setTimeout(resolve, 500));

describe('InformationCategoryPersonalForm benefits plan reset', () => {
  beforeEach(() => {
    mutationSpy.mockClear();
  });

  it('does not reset the plan while the constants are loading', async () => {
    const { getByTestId } = render(<TestComponent constants="loading" />);

    await waitFor(() =>
      expect(getByTestId('saved-plan')).toHaveTextContent(
        MpdGoalBenefitsConstantPlanEnum.Select,
      ),
    );
    await settle();

    expect(resetCalls()).toHaveLength(0);
  });

  it('does not reset the plan when the constants are unavailable', async () => {
    const { getByTestId } = render(<TestComponent constants="unavailable" />);

    await waitFor(() =>
      expect(getByTestId('saved-plan')).toHaveTextContent(
        MpdGoalBenefitsConstantPlanEnum.Select,
      ),
    );
    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('GoalCalculatorConstants'),
    );
    await settle();

    expect(resetCalls()).toHaveLength(0);
    expect(getByTestId('saved-plan')).toHaveTextContent(
      MpdGoalBenefitsConstantPlanEnum.Select,
    );
  });

  it('resets the same plan and family size again after an earlier reset succeeded', async () => {
    const { getByRole, findByRole, getByTestId } = render(<TestComponent />);

    // The first reset succeeds and clears the plan
    await waitFor(() => expect(resetCalls()).toHaveLength(1));
    await waitFor(() =>
      expect(getByTestId('saved-plan')).toHaveTextContent('none'),
    );

    // Married with 1-2 children offers the Select plan, so pick it there
    userEvent.click(getByRole('combobox', { name: 'Family Size' }));
    userEvent.click(
      await findByRole('option', { name: 'Married with 1-2 children' }),
    );
    await waitFor(() =>
      expect(getByRole('combobox', { name: 'Benefits Plan' })).toBeEnabled(),
    );
    userEvent.click(getByRole('combobox', { name: 'Benefits Plan' }));
    userEvent.click(await findByRole('option', { name: 'Select' }));
    await waitFor(() =>
      expect(getByTestId('saved-plan')).toHaveTextContent(
        MpdGoalBenefitsConstantPlanEnum.Select,
      ),
    );

    // Going back to Married with no children makes Select not fit again
    userEvent.click(getByRole('combobox', { name: 'Family Size' }));
    userEvent.click(
      await findByRole('option', { name: 'Married with no children' }),
    );

    await waitFor(() => expect(resetCalls()).toHaveLength(2));
    await waitFor(() =>
      expect(getByTestId('saved-plan')).toHaveTextContent('none'),
    );
    await settle();
    expect(resetCalls()).toHaveLength(2);
  });

  it('tries a failed reset again after the plan fits a family size in between', async () => {
    const { getByRole, findByRole, getByTestId } = render(
      <TestComponent resetFails />,
    );

    // The first reset fails and rolls back, so the goal keeps Select
    await waitFor(() => expect(resetCalls()).toHaveLength(1));
    await settle();

    // Married with 1-2 children offers Select, so the plan fits there
    userEvent.click(getByRole('combobox', { name: 'Family Size' }));
    userEvent.click(
      await findByRole('option', { name: 'Married with 1-2 children' }),
    );
    await settle();
    expect(resetCalls()).toHaveLength(1);

    // Back to Married with no children, where Select doesn't fit again
    userEvent.click(getByRole('combobox', { name: 'Family Size' }));
    userEvent.click(
      await findByRole('option', { name: 'Married with no children' }),
    );

    await waitFor(() => expect(resetCalls()).toHaveLength(2));
    await settle();
    expect(resetCalls()).toHaveLength(2);
    expect(getByTestId('saved-plan')).toHaveTextContent(
      MpdGoalBenefitsConstantPlanEnum.Select,
    );
  });
});
