import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { InformationCategory } from 'src/components/HrTools/GoalCalculator/CalculatorSettings/Categories/InformationCategory/InformationCategory';
import {
  GoalCalculatorTestWrapper,
  constantsMock,
  goalCalculationMock,
} from 'src/components/HrTools/GoalCalculator/GoalCalculatorTestWrapper';
import {
  MpdGoalBenefitsConstantPlanEnum,
  MpdGoalBenefitsConstantSizeEnum,
} from 'src/graphql/types.generated';

// Jest fails the test if a rejected save is left unhandled, so a failing-save
// test passing also proves the failed save was caught.

const mutationSpy = jest.fn();

interface TestComponentProps {
  benefitsPlan: MpdGoalBenefitsConstantPlanEnum;
  saveFails?: boolean;
  readOnly?: boolean;
}

const TestComponent: React.FC<TestComponentProps> = ({
  benefitsPlan,
  saveFails = false,
  readOnly = false,
}) => (
  <GqlMockedProvider
    mocks={{
      GoalCalculation: {
        goalCalculation: {
          ...goalCalculationMock,
          readOnly,
          // Married with no children only offers the Base plan
          familySize: MpdGoalBenefitsConstantSizeEnum.MarriedNoChildren,
          benefitsPlan,
          geographicLocation: null,
          secaExempt: false,
        },
      },
      GoalCalculatorConstants: { constant: constantsMock },
      GetUser: { user: { avatar: 'avatar.jpg' } },
      UpdateGoalCalculation: saveFails
        ? {
            updateGoalCalculation: () => {
              throw new GraphQLError('Server error');
            },
          }
        : {
            // The server answers with the same goal, plan cleared
            updateGoalCalculation: {
              goalCalculation: {
                ...goalCalculationMock,
                readOnly,
                familySize: MpdGoalBenefitsConstantSizeEnum.MarriedNoChildren,
                benefitsPlan: null,
                geographicLocation: null,
                secaExempt: false,
              },
            },
          },
    }}
    onCall={mutationSpy}
  >
    <GoalCalculatorTestWrapper noMocks>
      <InformationCategory />
    </GoalCalculatorTestWrapper>
  </GqlMockedProvider>
);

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
    render(
      <TestComponent
        benefitsPlan={MpdGoalBenefitsConstantPlanEnum.Select}
        saveFails
      />,
    );

    await waitFor(() => expect(resetCalls()).toHaveLength(1));
    await settle();

    expect(resetCalls()).toHaveLength(1);
  });

  it('sends a successful reset once and clears the plan', async () => {
    render(
      <TestComponent benefitsPlan={MpdGoalBenefitsConstantPlanEnum.Select} />,
    );

    await waitFor(() => expect(resetCalls()).toHaveLength(1));
    await settle();

    expect(resetCalls()).toHaveLength(1);
  });

  it('does not reset a plan that fits the family size', async () => {
    render(
      <TestComponent benefitsPlan={MpdGoalBenefitsConstantPlanEnum.Base} />,
    );

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('GoalCalculation'),
    );
    await settle();

    expect(resetCalls()).toHaveLength(0);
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
