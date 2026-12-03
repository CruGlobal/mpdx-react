import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { DebtQuestions } from 'src/components/HrTools/NsoMpdQuestionnaire/FinancialInformation/DebtQuestions';
import { newStaffQuestionnaireMock } from 'src/components/HrTools/NsoMpdQuestionnaire/NsoMpdQuestionnaireTestWrapper';
import { NsoMpdQuestionnaireProvider } from 'src/components/HrTools/NsoMpdQuestionnaire/Shared/NsoMpdQuestionnaireContext';
import theme from 'src/theme';

// Jest fails the test if a rejected save is left unhandled, so the test
// passing proves the failed save was caught.

const mutationSpy = jest.fn();

const TestComponent: React.FC = () => (
  <ThemeProvider theme={theme}>
    <TestRouter router={{ query: { accountListId: 'account-list-1' } }}>
      <GqlMockedProvider
        mocks={{
          GetUser: {
            user: { avatar: 'avatar.jpg', staffAccountId: '000123456' },
          },
          NewStaffQuestionnaire: {
            newStaffQuestionnaire: {
              ...newStaffQuestionnaireMock,
              studentLoanMonthlyPayment: null,
              carLoanMonthlyPayment: null,
              creditCardDebtMonthlyPayment: null,
            },
          },
          UpdateNewStaffQuestionnaire: {
            updateNewStaffQuestionnaire: () => {
              throw new GraphQLError('Server error');
            },
          },
        }}
        onCall={mutationSpy}
      >
        <SnackbarProvider>
          <NsoMpdQuestionnaireProvider>
            <DebtQuestions />
          </NsoMpdQuestionnaireProvider>
        </SnackbarProvider>
      </GqlMockedProvider>
    </TestRouter>
  </ThemeProvider>
);

describe('MPDX-10394 New Staff questionnaire debt failed save', () => {
  it('catches a failed save when "No" debt is chosen', async () => {
    const { findByRole } = render(<TestComponent />);

    userEvent.click(await findByRole('radio', { name: 'No' }));

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNewStaffQuestionnaire',
        {
          input: {
            attributes: {
              studentLoanMonthlyPayment: 0,
              carLoanMonthlyPayment: 0,
              creditCardDebtMonthlyPayment: 0,
            },
          },
        },
      ),
    );
    // Let the rejected mutation settle so an unhandled rejection would surface
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
});
