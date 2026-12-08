import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { MockLinkCallHandler } from 'graphql-ergonomock/dist/apollo/MockLink';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import theme from 'src/theme';
import {
  NsoMpdQuestionnaireTestWrapper,
  newStaffQuestionnaireMock,
} from '../NsoMpdQuestionnaireTestWrapper';
import { NewStaffQuestionnaireQuery } from '../Shared/NewStaffQuestionnaire.generated';
import { NsoMpdQuestionnaireProvider } from '../Shared/NsoMpdQuestionnaireContext';
import { DebtQuestions } from './DebtQuestions';

const mutationSpy = jest.fn();

const TestComponent: React.FC<{
  onCall?: MockLinkCallHandler;
  newStaffQuestionnaire?: React.ComponentProps<
    typeof NsoMpdQuestionnaireTestWrapper
  >['newStaffQuestionnaire'];
}> = ({ onCall, newStaffQuestionnaire }) => (
  <NsoMpdQuestionnaireTestWrapper
    onCall={onCall}
    newStaffQuestionnaire={newStaffQuestionnaire}
  >
    <DebtQuestions />
  </NsoMpdQuestionnaireTestWrapper>
);

const FailingSaveComponent: React.FC = () => (
  <ThemeProvider theme={theme}>
    <TestRouter>
      <GqlMockedProvider<{ NewStaffQuestionnaire: NewStaffQuestionnaireQuery }>
        mocks={{
          NewStaffQuestionnaire: {
            newStaffQuestionnaire: { ...newStaffQuestionnaireMock },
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

const studentLoanQuestion =
  'What is your monthly payment for all of your student loan debt?';
const carQuestion = 'What is your monthly payment for all of your car debt?';
const creditCardQuestion =
  'What is your monthly payment for all of your credit card debt?';
const requiredError = 'Please enter an amount, or 0 if you have none.';

describe('DebtQuestions', () => {
  it('renders the debt question with Yes and No options', () => {
    const { getByRole } = render(<TestComponent />);

    expect(
      getByRole('radiogroup', {
        name: 'Do you have any student loan, car, or credit card debt?',
      }),
    ).toBeInTheDocument();
    expect(getByRole('radio', { name: 'Yes' })).toBeInTheDocument();
    expect(getByRole('radio', { name: 'No' })).toBeInTheDocument();
  });

  it('marks the debt question as required', () => {
    const { getByRole } = render(<TestComponent />);

    expect(
      getByRole('radiogroup', {
        name: 'Do you have any student loan, car, or credit card debt?',
      }),
    ).toHaveAttribute('aria-required', 'true');
  });

  it('seeds "Yes" and reveals the payment fields when debt is already saved', async () => {
    const { findByRole } = render(
      <TestComponent
        newStaffQuestionnaire={{ studentLoanMonthlyPayment: 50 }}
      />,
    );

    expect(
      await findByRole('radio', { name: 'Yes', checked: true }),
    ).toBeInTheDocument();
    expect(
      await findByRole('spinbutton', { name: studentLoanQuestion }),
    ).toBeInTheDocument();
  });

  it('seeds "Yes" when some debt fields are saved and the rest are null', async () => {
    const { findByRole } = render(
      <TestComponent
        newStaffQuestionnaire={{
          studentLoanMonthlyPayment: 50,
          carLoanMonthlyPayment: null,
          creditCardDebtMonthlyPayment: null,
        }}
      />,
    );

    expect(
      await findByRole('radio', { name: 'Yes', checked: true }),
    ).toBeInTheDocument();
  });

  it('seeds "No" when all debt fields are saved as 0', async () => {
    const { findByRole } = render(
      <TestComponent
        newStaffQuestionnaire={{
          studentLoanMonthlyPayment: 0,
          carLoanMonthlyPayment: 0,
          creditCardDebtMonthlyPayment: 0,
        }}
      />,
    );

    expect(
      await findByRole('radio', { name: 'No', checked: true }),
    ).toBeInTheDocument();
  });

  it('shows the debt-question error once the group is touched without a selection', () => {
    const { getByRole, getByText } = render(<TestComponent />);

    getByRole('radio', { name: 'Yes' }).focus();
    userEvent.tab();

    expect(getByText('Please select an answer.')).toBeInTheDocument();
  });

  it('hides the payment fields until Yes is selected', () => {
    const { queryByRole } = render(<TestComponent />);

    expect(
      queryByRole('spinbutton', { name: studentLoanQuestion }),
    ).not.toBeInTheDocument();
  });

  it('reveals all three payment fields when Yes is selected', () => {
    const { getByRole } = render(<TestComponent />);

    userEvent.click(getByRole('radio', { name: 'Yes' }));

    expect(
      getByRole('spinbutton', { name: studentLoanQuestion }),
    ).toBeInTheDocument();
    expect(getByRole('spinbutton', { name: carQuestion })).toBeInTheDocument();
    expect(
      getByRole('spinbutton', { name: creditCardQuestion }),
    ).toBeInTheDocument();
  });

  it('asks for the monthly payment, not the balance, once Yes is selected', () => {
    const { getByRole, getByText, queryByText } = render(<TestComponent />);

    expect(
      queryByText('Enter your monthly payment only'),
    ).not.toBeInTheDocument();
    userEvent.click(getByRole('radio', { name: 'Yes' }));

    expect(getByText('Enter your monthly payment only')).toBeInTheDocument();
    expect(
      getByText(
        "Not your total balance. If you aren't sure of the exact amount for student loans yet, give your best estimate.",
      ),
    ).toBeInTheDocument();
  });

  it('hides the payment fields again when switching to No', () => {
    const { getByRole, queryByRole } = render(<TestComponent />);

    userEvent.click(getByRole('radio', { name: 'Yes' }));
    expect(
      getByRole('spinbutton', { name: studentLoanQuestion }),
    ).toBeInTheDocument();

    userEvent.click(getByRole('radio', { name: 'No' }));
    expect(
      queryByRole('spinbutton', { name: studentLoanQuestion }),
    ).not.toBeInTheDocument();
  });

  it('shows a required error on each payment field once it is touched', () => {
    const { getByRole, getAllByText } = render(<TestComponent />);

    userEvent.click(getByRole('radio', { name: 'Yes' }));

    [studentLoanQuestion, carQuestion, creditCardQuestion].forEach((name) => {
      getByRole('spinbutton', { name }).focus();
      userEvent.tab();
    });

    expect(getAllByText(requiredError)).toHaveLength(3);
  });

  it('accepts 0 as a valid amount', () => {
    const { getByRole, queryByText } = render(<TestComponent />);

    userEvent.click(getByRole('radio', { name: 'Yes' }));
    userEvent.type(getByRole('spinbutton', { name: studentLoanQuestion }), '0');
    userEvent.type(getByRole('spinbutton', { name: carQuestion }), '0');
    userEvent.type(getByRole('spinbutton', { name: creditCardQuestion }), '0');

    expect(queryByText(requiredError)).not.toBeInTheDocument();
  });

  it('renders the debt question as a label above the options', () => {
    const { getByText } = render(<TestComponent />);

    expect(
      getByText('Do you have any student loan, car, or credit card debt?')
        .tagName,
    ).toBe('SPAN');
  });

  it('saves zero for every debt field when the user has no debt', async () => {
    const { getByRole } = render(<TestComponent onCall={mutationSpy} />);

    userEvent.click(getByRole('radio', { name: 'No' }));

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNewStaffQuestionnaire',
        {
          input: {
            accountListId: 'account-list-1',
            attributes: {
              studentLoanMonthlyPayment: 0,
              carLoanMonthlyPayment: 0,
              creditCardDebtMonthlyPayment: 0,
            },
          },
        },
      ),
    );
  });

  // Jest fails a test that leaves a rejected promise unhandled
  it('catches a failed save when the user has no debt', async () => {
    const { findByRole } = render(<FailingSaveComponent />);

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
    // Let the rejected save settle so an unhandled rejection would surface
    await new Promise((resolve) => setTimeout(resolve, 50));
  });

  it('disables the debt question once the questionnaire is submitted', async () => {
    const { getByRole } = render(
      <TestComponent newStaffQuestionnaire={{ completed: true }} />,
    );

    await waitFor(() =>
      expect(getByRole('radio', { name: 'Yes' })).toBeDisabled(),
    );
    expect(getByRole('radio', { name: 'No' })).toBeDisabled();
  });
});
