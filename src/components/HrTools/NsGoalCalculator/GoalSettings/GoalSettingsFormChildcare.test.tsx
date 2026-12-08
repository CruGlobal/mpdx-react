import React from 'react';
import { render } from '@testing-library/react';
import {
  NsGoalCalculatorTestWrapper,
  defaultGoalCalculation,
} from '../NsGoalCalculatorTestWrapper';
import { GoalSettingsForm } from './GoalSettingsForm';
import { GoalSettingsNavigationProvider } from './GoalSettingsNavigationContext';

const renderForm = (childcareOffered: boolean) =>
  render(
    <NsGoalCalculatorTestWrapper
      goalCalculationMock={{
        newStaffGoalCalculation: {
          ...defaultGoalCalculation,
          childcareOffered,
        },
      }}
    >
      <GoalSettingsNavigationProvider>
        <GoalSettingsForm accountListId="account-list-1" />
      </GoalSettingsNavigationProvider>
    </NsGoalCalculatorTestWrapper>,
  );

describe('GoalSettingsForm childcare', () => {
  it('shows Number Needing Childcare when the training offers childcare', async () => {
    const { findByRole } = renderForm(true);

    expect(
      await findByRole('spinbutton', { name: 'Number Needing Childcare' }),
    ).toBeInTheDocument();
  });

  it('hides Number Needing Childcare when the training does not offer childcare', async () => {
    const { findByRole, queryByRole } = renderForm(false);

    expect(
      await findByRole('spinbutton', { name: 'Support Raised for NSO' }),
    ).toBeInTheDocument();
    expect(
      queryByRole('spinbutton', { name: 'Number Needing Childcare' }),
    ).not.toBeInTheDocument();
  });
});
