import React from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NewStaffQuestionnaireMaritalStatusEnum } from 'src/graphql/types.generated';
import {
  NsGoalCalculatorTestWrapper,
  defaultGoalCalculation,
} from '../NsGoalCalculatorTestWrapper';
import { GoalSettingsForm } from './GoalSettingsForm';
import { GoalSettingsNavigationProvider } from './GoalSettingsNavigationContext';

const accountListId = 'account-list-1';

const seniorStaffMock = {
  newStaffGoalCalculation: {
    ...defaultGoalCalculation,
    maritalStatus: NewStaffQuestionnaireMaritalStatusEnum.Married,
    spouseJoining: false,
  },
};

const mutationSpy = jest.fn();

// The whole form re-validates on every keystroke, so give typing room on CI.
jest.setTimeout(15000);

describe('GoalSettingsForm household transfers', () => {
  it('saves the household staff conference and account transfer amounts', async () => {
    const { findByRole, getByRole } = render(
      <NsGoalCalculatorTestWrapper
        onCall={mutationSpy}
        goalCalculationMock={seniorStaffMock}
      >
        <GoalSettingsNavigationProvider>
          <GoalSettingsForm accountListId={accountListId} />
        </GoalSettingsNavigationProvider>
      </NsGoalCalculatorTestWrapper>,
    );

    const conference = await findByRole('spinbutton', {
      name: 'Staff Conference Transfer',
    });
    userEvent.clear(conference);
    userEvent.type(conference, '150');
    const transfers = getByRole('spinbutton', { name: 'Account Transfers' });
    userEvent.clear(transfers);
    userEvent.type(transfers, '75');
    userEvent.click(getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNewStaffGoalCalculation',
        {
          input: {
            accountListId,
            id: 'goal-calculation-1',
            attributes: {
              staffConferenceTransfer: 150,
              accountTransfers: 75,
            },
          },
        },
      ),
    );
  });
});
