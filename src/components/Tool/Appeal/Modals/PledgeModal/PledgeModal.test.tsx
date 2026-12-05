import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { AdapterLuxon } from '@mui/x-date-pickers/AdapterLuxon';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { ApolloErgonoMockMap } from 'graphql-ergonomock';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { AppealsWrapper } from 'pages/accountLists/[accountListId]/tools/appeals/AppealsWrapper';
import { PledgeStatusEnum } from 'src/graphql/types.generated';
import theme from 'src/theme';
import {
  AppealStatusEnum,
  AppealsContext,
  AppealsType,
} from '../../AppealsContext/AppealsContext';
import { AppealContactInfoFragment } from '../../AppealsContext/contacts.generated';
import { defaultContact } from '../../List/ContactRow/ContactRowMock';
import {
  CreateAccountListPledgeMutation,
  UpdateAccountListPledgeMutation,
} from './ContactPledge.generated';
import { PledgeModal } from './PledgeModal';

const accountListId = 'abc';
const appealId = 'appealId';
const router = {
  query: { accountListId },
  isReady: true,
};
const defaultPledge = {
  id: 'pledgeId',
  amount: 110,
  amountCurrency: 'USD',
  appeal: {
    id: appealId,
  },
  expectedDate: '2024-08-08',
  status: PledgeStatusEnum.NotReceived,
};
const handleClose = jest.fn();
const mutationSpy = jest.fn();
const mockEnqueue = jest.fn();
jest.mock('notistack', () => ({
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  ...jest.requireActual('notistack'),
  useSnackbar: () => {
    return {
      enqueueSnackbar: mockEnqueue,
    };
  },
}));

const defaultUpdateAccountListPledge = {
  pledge: {
    id: defaultPledge.id,
    status: PledgeStatusEnum.NotReceived,
  },
};
const defaultCreateAccountListPledge = {
  pledge: {
    id: 'abc',
    status: PledgeStatusEnum.NotReceived,
    amount: defaultPledge.amount,
    amountCurrency: defaultPledge.amountCurrency,
  },
};

interface ComponentsProps {
  pledge?: AppealContactInfoFragment['pledges'][0];
  selectedAppealStatus?: AppealStatusEnum;
  updateAccountListPledge?: UpdateAccountListPledgeMutation['updateAccountListPledge'];
  createAccountListPledge?: CreateAccountListPledgeMutation['createAccountListPledge'];
  mocks?: ApolloErgonoMockMap;
}

const Components = ({
  pledge = undefined,
  selectedAppealStatus,
  updateAccountListPledge = defaultUpdateAccountListPledge,
  createAccountListPledge = defaultCreateAccountListPledge,
  mocks,
}: ComponentsProps) => (
  <LocalizationProvider dateAdapter={AdapterLuxon}>
    <SnackbarProvider>
      <ThemeProvider theme={theme}>
        <TestRouter router={router}>
          <GqlMockedProvider
            onCall={mutationSpy}
            mocks={{
              UpdateAccountListPledge: { updateAccountListPledge },
              CreateAccountListPledge: { createAccountListPledge },
              ...mocks,
            }}
          >
            <AppealsWrapper>
              <AppealsContext.Provider
                value={
                  {
                    accountListId,
                    appealId: appealId,
                  } as unknown as AppealsType
                }
              >
                <PledgeModal
                  handleClose={handleClose}
                  contact={defaultContact}
                  pledge={pledge}
                  selectedAppealStatus={selectedAppealStatus}
                />
              </AppealsContext.Provider>
            </AppealsWrapper>
          </GqlMockedProvider>
        </TestRouter>
      </ThemeProvider>
    </SnackbarProvider>
  </LocalizationProvider>
);

describe('PledgeModal', () => {
  beforeEach(() => {
    handleClose.mockClear();
  });
  it('default', async () => {
    const { getByRole, getByText, findByRole } = render(<Components />);

    expect(
      getByRole('heading', { name: 'Add Commitment' }),
    ).toBeInTheDocument();

    expect(getByText('You are adding a commitment for')).toBeInTheDocument();
    expect(getByText(defaultContact.name)).toBeInTheDocument();

    expect(getByRole('textbox', { name: 'Amount' })).toBeInTheDocument();
    expect(getByText('Currency')).toBeInTheDocument();

    expect(
      await findByRole('combobox', { name: 'Currency' }),
    ).toBeInTheDocument();

    expect(getByRole('textbox', { name: 'Expected Date' })).toBeInTheDocument();
    expect(getByRole('combobox', { name: 'Status' })).toBeInTheDocument();

    expect(getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('should close modal', () => {
    const { getByRole } = render(<Components />);

    expect(handleClose).toHaveBeenCalledTimes(0);
    userEvent.click(getByRole('button', { name: 'Cancel' }));
    expect(handleClose).toHaveBeenCalledTimes(1);

    userEvent.click(getByRole('button', { name: 'Close' }));
    expect(handleClose).toHaveBeenCalledTimes(2);
  });

  describe('Warnings when trying to change pledge status but the server does not update', () => {
    it('shows a warning when moving contact from Asked to Received', async () => {
      const { getByRole } = render(
        <Components
          selectedAppealStatus={AppealStatusEnum.ReceivedNotProcessed}
        />,
      );

      const amountInput = getByRole('textbox', { name: 'Amount' });
      userEvent.type(amountInput, '100');

      userEvent.click(getByRole('button', { name: 'Save' }));

      await waitFor(() =>
        expect(mockEnqueue).toHaveBeenCalledWith(
          'Unable to move contact to the "Received" column as gift has not been received by Cru. Status set to "Committed".',
          {
            variant: 'warning',
          },
        ),
      );
      expect(mockEnqueue).toHaveBeenCalledWith(
        'Successfully added commitment to appeal',
        {
          variant: 'success',
        },
      );
    });

    it('shows a warning when moving contact from Commitment to Received', async () => {
      const { getByRole } = render(
        <Components
          pledge={defaultPledge}
          selectedAppealStatus={AppealStatusEnum.ReceivedNotProcessed}
        />,
      );

      userEvent.click(getByRole('button', { name: 'Save' }));

      await waitFor(() =>
        expect(mockEnqueue).toHaveBeenCalledWith(
          'Unable to move contact to the "Received" column as gift has not been received by Cru. Status set to "Committed".',
          {
            variant: 'warning',
          },
        ),
      );
      expect(mockEnqueue).toHaveBeenCalledWith(
        'Successfully edited commitment',
        {
          variant: 'success',
        },
      );
    });

    it('shows a warning when moving contact from Received to Commitment', async () => {
      const { getByRole } = render(
        <Components
          pledge={defaultPledge}
          selectedAppealStatus={AppealStatusEnum.NotReceived}
          updateAccountListPledge={{
            pledge: {
              ...defaultUpdateAccountListPledge.pledge,
              status: PledgeStatusEnum.ReceivedNotProcessed,
            },
          }}
        />,
      );

      userEvent.click(getByRole('button', { name: 'Save' }));

      await waitFor(() =>
        expect(mockEnqueue).toHaveBeenCalledWith(
          'Unable to move contact to the "Committed" column as part of the pledge has been Received.',
          {
            variant: 'warning',
          },
        ),
      );
      expect(mockEnqueue).toHaveBeenCalledWith(
        'Successfully edited commitment',
        {
          variant: 'success',
        },
      );
    });

    it('shows a warning when moving contact from Processed to Commitment', async () => {
      const { getByRole } = render(
        <Components
          pledge={defaultPledge}
          selectedAppealStatus={AppealStatusEnum.NotReceived}
          updateAccountListPledge={{
            pledge: {
              ...defaultUpdateAccountListPledge.pledge,
              status: PledgeStatusEnum.Processed,
            },
          }}
        />,
      );

      userEvent.click(getByRole('button', { name: 'Save' }));

      await waitFor(() =>
        expect(mockEnqueue).toHaveBeenCalledWith(
          'Unable to move contact here as this gift is already processed.',
          {
            variant: 'warning',
          },
        ),
      );
      expect(mockEnqueue).toHaveBeenCalledWith(
        'Successfully edited commitment',
        {
          variant: 'success',
        },
      );
    });
  });

  it('Add commitment', async () => {
    const { getByRole, findByText, queryByText } = render(<Components />);

    expect(mutationSpy).toHaveBeenCalledTimes(0);

    const amountInput = getByRole('textbox', { name: 'Amount' });
    userEvent.clear(amountInput);
    userEvent.type(amountInput, '0');
    userEvent.tab();

    expect(
      await findByText(/must use a positive number for amount/i),
    ).toBeInTheDocument();

    userEvent.clear(amountInput);
    userEvent.tab();
    expect(await findByText('Amount is required')).toBeInTheDocument();

    userEvent.type(amountInput, '100');
    await waitFor(() => {
      expect(
        queryByText(/must use a positive number for amount/i),
      ).not.toBeInTheDocument();
      expect(queryByText('Amount is required')).not.toBeInTheDocument();
    });

    userEvent.click(getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(mutationSpy).toHaveGraphqlOperation('CreateAccountListPledge', {
        input: {
          accountListId,
          attributes: {
            appealId: appealId,
            contactId: defaultContact.id,
            amount: 100,
            amountCurrency: 'USD',
            expectedDate: '2020-01-01',
            status: PledgeStatusEnum.NotReceived,
          },
        },
      });
    });
  });

  it('disables Save after a failed create until the user changes something', async () => {
    // Reproduces the incident behind monitor 312883915: the API rejected
    // createAccountListPledge with "Contact has already been taken" and the
    // user clicked Save repeatedly on the exact same input, which Datadog RUM
    // recorded as rage/error clicks. Save must stay disabled on that input
    // until something actually changes.
    const { getByRole, findByText, queryByText } = render(
      <Components
        mocks={{
          CreateAccountListPledge: {
            createAccountListPledge: () => {
              throw new GraphQLError(
                'Validation failed: Contact has already been taken',
              );
            },
          },
        }}
      />,
    );

    const amountInput = getByRole('textbox', { name: 'Amount' });
    userEvent.clear(amountInput);
    userEvent.type(amountInput, '100');

    const saveButton = getByRole('button', { name: 'Save' });
    userEvent.click(saveButton);

    expect(
      await findByText(
        'That submission failed — change something above before trying again.',
      ),
    ).toBeInTheDocument();
    // user-event refuses to click a disabled button, so asserting it is
    // disabled is what guarantees the identical request can't fire again.
    await waitFor(() => expect(saveButton).toBeDisabled());
    expect(mockEnqueue).toHaveBeenCalledWith(
      'Unable to add commitment to appeal',
      { variant: 'error' },
    );

    userEvent.clear(amountInput);
    userEvent.type(amountInput, '150');

    await waitFor(() => expect(saveButton).not.toBeDisabled());
    expect(
      queryByText(
        'That submission failed — change something above before trying again.',
      ),
    ).not.toBeInTheDocument();
  });

  it('Edit commitment', async () => {
    const pledgeId = 'pledge-1';
    const { getByRole, getByText, findByText } = render(
      <Components
        pledge={{
          id: pledgeId,
          amount: 444,
          amountCurrency: 'USD',
          appeal: {
            id: 'appeal-1',
          },
          expectedDate: '2024-08-08',
          status: PledgeStatusEnum.ReceivedNotProcessed,
        }}
      />,
    );

    expect(mutationSpy).toHaveBeenCalledTimes(0);

    expect(
      getByRole('heading', { name: 'Edit Commitment' }),
    ).toBeInTheDocument();
    expect(getByText('You are editing the commitment for')).toBeInTheDocument();

    const amountInput = getByRole('textbox', { name: 'Amount' });

    expect(amountInput).toHaveValue('444');
    expect(getByRole('textbox', { name: 'Expected Date' })).toHaveValue(
      '08/08/2024',
    );

    expect(await findByText('Received')).toBeInTheDocument();

    userEvent.clear(amountInput);
    userEvent.type(amountInput, '500');

    userEvent.click(getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(mutationSpy).toHaveGraphqlOperation('UpdateAccountListPledge', {
        input: {
          pledgeId,
          attributes: {
            id: pledgeId,
            appealId: appealId,
            contactId: defaultContact.id,
            amount: 500,
            amountCurrency: 'USD',
            expectedDate: '2024-08-08',
            status: PledgeStatusEnum.ReceivedNotProcessed,
          },
        },
      });
    });
  });

  it('Edit Processed commitment', async () => {
    const { getByRole, findByText } = render(
      <Components
        pledge={{
          id: 'abc',
          amount: 444,
          amountCurrency: 'USD',
          appeal: {
            id: 'appeal-1',
          },
          expectedDate: '2024-08-08',
          status: PledgeStatusEnum.Processed,
        }}
      />,
    );

    expect(
      getByRole('heading', { name: 'Edit Commitment' }),
    ).toBeInTheDocument();

    expect(getByRole('textbox', { name: 'Amount' })).toBeDisabled();
    expect(await findByText('Given')).toBeInTheDocument();
    expect(getByRole('combobox', { name: 'Status' })).toHaveClass(
      'Mui-disabled',
    );
  });

  it('can not select the status given if the pledge does not have the status "given"', async () => {
    const { getByRole, queryByRole } = render(
      <Components
        pledge={{
          id: 'abc',
          amount: 444,
          amountCurrency: 'USD',
          appeal: {
            id: 'appeal-1',
          },
          expectedDate: '2024-08-08',
          status: PledgeStatusEnum.NotReceived,
        }}
      />,
    );

    userEvent.click(getByRole('combobox', { name: 'Status' }));

    expect(getByRole('option', { name: 'Committed' })).toBeInTheDocument();
    expect(getByRole('option', { name: 'Received' })).toBeInTheDocument();
    expect(queryByRole('option', { name: 'Given' })).not.toBeInTheDocument();
  });

  describe('Warning when switching status to Received', () => {
    test.each([
      {
        testName: 'New Pledge should show warnings',
        pledge: undefined,
        expectToFindWarnings: true,
      },
      {
        testName: 'Existing Pledge should show warnings',
        pledge: {
          ...defaultPledge,
          status: PledgeStatusEnum.NotReceived,
        },
        expectToFindWarnings: true,
      },
      {
        testName:
          'Existing Pledge with status "Received" should not show warnings',
        pledge: {
          ...defaultPledge,
          status: PledgeStatusEnum.ReceivedNotProcessed,
        },
        expectToFindWarnings: false,
      },
    ])('$testName', ({ pledge, expectToFindWarnings }) => {
      const { getByRole, queryByTestId } = render(
        <Components pledge={pledge} />,
      );

      userEvent.click(getByRole('combobox', { name: 'Status' }));
      userEvent.click(getByRole('option', { name: 'Received' }));

      const warning = queryByTestId('received-warnings');
      if (expectToFindWarnings) {
        // eslint-disable-next-line jest/no-conditional-expect
        expect(warning).toBeInTheDocument();
      } else {
        // eslint-disable-next-line jest/no-conditional-expect
        expect(warning).not.toBeInTheDocument();
      }
    });
  });
});
