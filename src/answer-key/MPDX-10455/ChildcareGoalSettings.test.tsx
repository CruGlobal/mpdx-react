import React from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GoalSettingsForm } from 'src/components/HrTools/NsGoalCalculator/GoalSettings/GoalSettingsForm';
import { GoalSettingsNavigationProvider } from 'src/components/HrTools/NsGoalCalculator/GoalSettings/GoalSettingsNavigationContext';
import {
  NsGoalCalculatorTestWrapper,
  defaultGoalCalculation,
} from 'src/components/HrTools/NsGoalCalculator/NsGoalCalculatorTestWrapper';
import { NewStaffQuestionnaireMaritalStatusEnum } from 'src/graphql/types.generated';

const accountListId = 'account-list-1';
const mutationSpy = jest.fn();

const calculationMock = (
  childcareOffered: boolean,
  overrides: Record<string, unknown> = {},
) => ({
  newStaffGoalCalculation: {
    ...defaultGoalCalculation,
    maritalStatus: NewStaffQuestionnaireMaritalStatusEnum.Married,
    spouseJoining: true,
    childcareChildrenCount: 2,
    childcareOffered,
    ...overrides,
  },
});

const TestComponent: React.FC<{
  goalCalculationMock: ReturnType<typeof calculationMock>;
}> = ({ goalCalculationMock }) => (
  <NsGoalCalculatorTestWrapper
    onCall={mutationSpy}
    goalCalculationMock={goalCalculationMock}
  >
    <GoalSettingsNavigationProvider>
      <GoalSettingsForm accountListId={accountListId} />
    </GoalSettingsNavigationProvider>
  </NsGoalCalculatorTestWrapper>
);

describe('MPDX-10455 Goal Settings: Number Needing Childcare', () => {
  beforeEach(() => mutationSpy.mockClear());

  it('AC9: hides Number Needing Childcare when the training does not offer childcare', async () => {
    const { findByRole, queryByRole } = render(
      <TestComponent goalCalculationMock={calculationMock(false)} />,
    );

    expect(
      await findByRole('spinbutton', { name: 'Support Raised for NSO' }),
    ).toBeInTheDocument();
    expect(
      queryByRole('spinbutton', { name: 'Number Needing Childcare' }),
    ).not.toBeInTheDocument();
  });

  // The household is hidden from viewers outside the MPD Goals team, so the flag can't come from it.
  it('AC9: shows Number Needing Childcare when the training offers childcare and the household is not visible', async () => {
    const { findByRole } = render(
      <TestComponent
        goalCalculationMock={calculationMock(true, {
          newStaffCohortAttendee: null,
        })}
      />,
    );

    expect(
      await findByRole('spinbutton', { name: 'Number Needing Childcare' }),
    ).toBeInTheDocument();
  });

  it('AC9: shows and edits Number Needing Childcare when the training offers childcare', async () => {
    const { findByRole, getByRole } = render(
      <TestComponent goalCalculationMock={calculationMock(true)} />,
    );

    const childcare = await findByRole('spinbutton', {
      name: 'Number Needing Childcare',
    });
    await waitFor(() => expect(childcare).toHaveValue(2));

    userEvent.clear(childcare);
    userEvent.type(childcare, '3');
    userEvent.click(getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNewStaffGoalCalculation',
        {
          input: {
            accountListId,
            attributes: { childcareChildrenCount: 3 },
          },
        },
      ),
    );
  });

  it('AC10: saving with the field hidden keeps the saved childcare number', async () => {
    const { findByRole } = render(
      <TestComponent goalCalculationMock={calculationMock(false)} />,
    );

    await findByRole('spinbutton', { name: 'Support Raised for NSO' });
    userEvent.click(await findByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNewStaffGoalCalculation',
        {
          input: {
            accountListId,
            attributes: { childcareChildrenCount: 2 },
          },
        },
      ),
    );
  });
});
