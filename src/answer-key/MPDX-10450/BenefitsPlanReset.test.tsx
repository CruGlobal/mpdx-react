import React from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { InformationCategory } from 'src/components/HrTools/GoalCalculator/CalculatorSettings/Categories/InformationCategory/InformationCategory';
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

// Jest fails the test if a rejected save is left unhandled (each one is
// reported as its own failure), so a failing-reset test passing also proves
// the failed save was caught (AC2).

const mutationSpy = jest.fn();

interface TestComponentProps {
  benefitsPlan: MpdGoalBenefitsConstantPlanEnum;
  resetFails?: boolean;
  readOnly?: boolean;
}

// Shows the plan the goal holds right now, so tests can see a reset land or
// roll back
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

const TestComponent: React.FC<TestComponentProps> = ({
  benefitsPlan,
  resetFails = false,
  readOnly = false,
}) => {
  // The server's copy of the goal. Saves update it, except a failing reset.
  const saved = {
    ...goalCalculationMock,
    readOnly,
    // Married with no children only offers the Base plan
    familySize: MpdGoalBenefitsConstantSizeEnum.MarriedNoChildren,
    benefitsPlan,
    geographicLocation: null,
    secaExempt: false,
  };

  return (
    <GqlMockedProvider
      mocks={{
        GoalCalculation: { goalCalculation: saved },
        GoalCalculatorConstants: { constant: constantsMock },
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

// Give a failed save time to roll back and, if the bug is there, start again
const settle = () => new Promise((resolve) => setTimeout(resolve, 500));

describe('MPDX-10450 benefits plan reset', () => {
  beforeEach(() => {
    mutationSpy.mockClear();
  });

  it('sends a failed reset once and does not retry it on its own', async () => {
    const { getByTestId } = render(
      <TestComponent
        benefitsPlan={MpdGoalBenefitsConstantPlanEnum.Select}
        resetFails
      />,
    );

    await waitFor(() => expect(resetCalls()).toHaveLength(1));
    await settle();

    expect(resetCalls()).toHaveLength(1);
    // The failed save rolled back, so the goal still holds the old plan
    expect(getByTestId('saved-plan')).toHaveTextContent(
      MpdGoalBenefitsConstantPlanEnum.Select,
    );
  });

  it('does not retry a failed reset when another field saves later', async () => {
    const { getByRole } = render(
      <TestComponent
        benefitsPlan={MpdGoalBenefitsConstantPlanEnum.Select}
        resetFails
      />,
    );

    await waitFor(() => expect(resetCalls()).toHaveLength(1));
    await settle();

    const firstName = getByRole('textbox', { name: 'First Name' });
    userEvent.clear(firstName);
    userEvent.type(firstName, 'Johnny');
    userEvent.tab();

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('UpdateGoalCalculation', {
        input: { attributes: { firstName: 'Johnny' } },
      }),
    );
    await settle();

    expect(resetCalls()).toHaveLength(1);
  });

  it('resets again when the family size changes to another size the plan does not fit', async () => {
    const { getByRole, findByRole } = render(
      <TestComponent
        benefitsPlan={MpdGoalBenefitsConstantPlanEnum.Select}
        resetFails
      />,
    );

    await waitFor(() => expect(resetCalls()).toHaveLength(1));
    await settle();

    // SOSA with 2-3 dependents only offers the Base plan too
    userEvent.click(getByRole('combobox', { name: 'Family Size' }));
    userEvent.click(
      await findByRole('option', { name: 'SOSA with 2-3 dependents' }),
    );

    await waitFor(() => expect(resetCalls()).toHaveLength(2));
    await settle();

    expect(resetCalls()).toHaveLength(2);
  });

  it('sends a successful reset once and clears the plan', async () => {
    const { getByTestId } = render(
      <TestComponent benefitsPlan={MpdGoalBenefitsConstantPlanEnum.Select} />,
    );

    await waitFor(() => expect(resetCalls()).toHaveLength(1));
    await settle();

    expect(resetCalls()).toHaveLength(1);
    expect(getByTestId('saved-plan')).toHaveTextContent('none');
  });

  it('does not reset a plan that fits the family size', async () => {
    const { getByTestId } = render(
      <TestComponent benefitsPlan={MpdGoalBenefitsConstantPlanEnum.Base} />,
    );

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('GoalCalculation'),
    );
    await settle();

    expect(resetCalls()).toHaveLength(0);
    expect(getByTestId('saved-plan')).toHaveTextContent(
      MpdGoalBenefitsConstantPlanEnum.Base,
    );
  });

  it('does not reset the plan on a read-only goal', async () => {
    render(
      <TestComponent
        benefitsPlan={MpdGoalBenefitsConstantPlanEnum.Select}
        readOnly
      />,
    );

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('GoalCalculation'),
    );
    await settle();

    expect(resetCalls()).toHaveLength(0);
  });
});
