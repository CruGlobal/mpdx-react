import React from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { GetUserQuery } from 'src/components/User/GetUser.generated';
import {
  MpdGoalBenefitsConstantPlanEnum,
  MpdGoalBenefitsConstantSizeEnum,
} from 'src/graphql/types.generated';
import { GoalCalculatorConstantsQuery } from 'src/hooks/goalCalculatorConstants.generated';
import {
  GoalCalculatorTestWrapper,
  constantsMock,
  goalCalculationMock,
} from '../../../GoalCalculatorTestWrapper';
import { GoalCalculationQuery } from '../../../Shared/GoalCalculation.generated';
import { InformationCategory } from './InformationCategory';

// Jest fails a test that leaves a rejected promise unhandled, so each test
// passing proves the failed save was caught.

const mutationSpy = jest.fn();

interface TestComponentProps {
  benefitsPlan?: MpdGoalBenefitsConstantPlanEnum;
}

const TestComponent: React.FC<TestComponentProps> = ({
  benefitsPlan = MpdGoalBenefitsConstantPlanEnum.Base,
}) => (
  <GqlMockedProvider<{
    GoalCalculation: GoalCalculationQuery;
    GoalCalculatorConstants: GoalCalculatorConstantsQuery;
    GetUser: GetUserQuery;
  }>
    mocks={{
      GoalCalculation: {
        goalCalculation: {
          ...goalCalculationMock,
          readOnly: false,
          familySize: MpdGoalBenefitsConstantSizeEnum.MarriedNoChildren,
          benefitsPlan,
          geographicLocation: null,
          secaExempt: false,
        },
      },
      GoalCalculatorConstants: { constant: constantsMock },
      GetUser: { user: { avatar: 'avatar.jpg' } },
      UpdateGoalCalculation: {
        updateGoalCalculation: () => {
          throw new GraphQLError('Server error');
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

// Let the rejected save settle so an unhandled rejection would surface
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

describe('InformationCategory when a save fails', () => {
  it('catches a failed benefits plan reset', async () => {
    // Married with no children only offers the Base plan, so the saved Select
    // plan is cleared as soon as the goal loads
    render(
      <TestComponent benefitsPlan={MpdGoalBenefitsConstantPlanEnum.Select} />,
    );

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('UpdateGoalCalculation', {
        input: { attributes: { benefitsPlan: null } },
      }),
    );
    await settle();
  });

  it('catches a failed geographic location save', async () => {
    const { getByRole, findByRole } = render(<TestComponent />);

    const input = getByRole('combobox', { name: 'Geographic Location' });
    await waitFor(() => expect(input).toBeEnabled());
    userEvent.click(input);
    userEvent.click(await findByRole('option', { name: 'Orlando, FL' }));

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('UpdateGoalCalculation', {
        input: { attributes: { geographicLocation: 'Orlando, FL' } },
      }),
    );
    await settle();
  });

  it('catches a failed SECA status save', async () => {
    const { getByRole, findByRole } = render(<TestComponent />);

    const select = getByRole('combobox', {
      name: 'SECA (Social Security) Status',
    });
    await waitFor(() =>
      expect(select).not.toHaveAttribute('aria-disabled', 'true'),
    );
    userEvent.click(select);
    userEvent.click(await findByRole('option', { name: 'Exempt' }));

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('UpdateGoalCalculation', {
        input: { attributes: { secaExempt: true } },
      }),
    );
    await settle();
  });
});
