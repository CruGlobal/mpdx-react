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
import {
  MpdGoalBenefitsConstantPlanEnum,
  MpdGoalBenefitsConstantSizeEnum,
} from 'src/graphql/types.generated';

// Jest fails the test if a rejected save is left unhandled, so each test
// passing proves the failed save was caught.

const mutationSpy = jest.fn();

interface TestComponentProps {
  benefitsPlan?: MpdGoalBenefitsConstantPlanEnum;
}

const TestComponent: React.FC<TestComponentProps> = ({
  benefitsPlan = MpdGoalBenefitsConstantPlanEnum.Base,
}) => (
  <GqlMockedProvider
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

// Let the rejected mutation settle so an unhandled rejection would surface
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

describe('MPDX-10394 Goal Calculator Information failed saves', () => {
  beforeEach(() => {
    mutationSpy.mockClear();
  });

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

    await waitFor(() =>
      expect(
        getByRole('combobox', { name: 'SECA (Social Security) Status' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    );
    userEvent.click(
      getByRole('combobox', { name: 'SECA (Social Security) Status' }),
    );
    userEvent.click(await findByRole('option', { name: 'Exempt' }));

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('UpdateGoalCalculation', {
        input: { attributes: { secaExempt: true } },
      }),
    );
    await settle();
  });
});
