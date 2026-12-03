import React from 'react';
import { ThemeProvider } from '@emotion/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { render, waitFor } from '__tests__/util/testingLibraryReactMock';
import { HcmQuery } from 'src/components/HrTools/Shared/HcmData/Hcm.generated';
import { AsrStatusEnum } from 'src/graphql/types.generated';
import theme from 'src/theme';
import { StaffAccountIdQuery } from '../../../Shared/StaffAccountId.generated';
import {
  AdditionalSalaryRequestQuery,
  DeleteAdditionalSalaryRequestMutation,
} from '../../AdditionalSalaryRequest.generated';
import { AdditionalSalaryRequestProvider } from '../../Shared/AdditionalSalaryRequestContext';
import { InProgressDisplay } from './InProgressDisplay';

const mutationSpy = jest.fn();
const mockEnqueue = jest.fn();
const mockPush = jest.fn();

jest.mock('notistack', () => ({
  ...jest.requireActual('notistack'),
  useSnackbar: () => ({ enqueueSnackbar: mockEnqueue }),
}));

interface TestComponentProps {
  withSpouse?: boolean;
  isSpouse?: boolean;
  deleteFails?: boolean;
}

const TestComponent: React.FC<TestComponentProps> = ({
  withSpouse = false,
  isSpouse = false,
  deleteFails = false,
}) => {
  const hcmData = {
    hcm: withSpouse
      ? [
          { staffInfo: { preferredName: 'John' } },
          { staffInfo: { preferredName: 'Jane' } },
        ]
      : [{ staffInfo: { preferredName: 'John' } }],
  };

  const additionalSalaryRequestData = {
    latestAdditionalSalaryRequest: {
      id: 'request-1',
      status: AsrStatusEnum.InProgress,
    },
  };

  const staffAccountIdData = {
    user: {
      staffAccountId: 'staff-1',
    },
  };

  return (
    <ThemeProvider theme={theme}>
      <TestRouter
        router={{
          query: {
            accountListId: 'account-list-1',
            ...(isSpouse ? { isSpouse: 'true' } : {}),
          },
          push: mockPush,
        }}
      >
        <SnackbarProvider>
          <GqlMockedProvider<{
            Hcm: HcmQuery;
            AdditionalSalaryRequest: AdditionalSalaryRequestQuery;
            StaffAccountId: StaffAccountIdQuery;
            DeleteAdditionalSalaryRequest: DeleteAdditionalSalaryRequestMutation;
          }>
            mocks={{
              Hcm: hcmData,
              AdditionalSalaryRequest: additionalSalaryRequestData,
              StaffAccountId: staffAccountIdData,
              ...(deleteFails && {
                DeleteAdditionalSalaryRequest: {
                  deleteAdditionalSalaryRequest: (() => {
                    throw new GraphQLError('Delete failed');
                  }) as never,
                },
              }),
            }}
            onCall={mutationSpy}
          >
            <AdditionalSalaryRequestProvider requestId="request-1">
              <InProgressDisplay />
            </AdditionalSalaryRequestProvider>
          </GqlMockedProvider>
        </SnackbarProvider>
      </TestRouter>
    </ThemeProvider>
  );
};

describe('InProgressDisplay', () => {
  it('renders component for single user', () => {
    const { getByText, queryByText } = render(<TestComponent />);

    expect(getByText('Your Additional Salary Request')).toBeInTheDocument();
    expect(
      getByText(
        'You have a saved Additional Salary Request in progress that has not been submitted.',
      ),
    ).toBeInTheDocument();
    expect(getByText('Continue Request')).toBeInTheDocument();
    expect(getByText('Discard & Start Over')).toBeInTheDocument();

    expect(
      queryByText(/Request additional salary for/),
    ).not.toBeInTheDocument();
  });

  it('renders component with married user', async () => {
    const { findByText } = render(<TestComponent withSpouse />);

    expect(
      await findByText('Request additional salary for Jane'),
    ).toBeInTheDocument();
  });

  it('should have a clickable Continue Request button', () => {
    const { getByRole } = render(<TestComponent />);

    const continueButton = getByRole('button', { name: 'Continue Request' });
    expect(continueButton).toBeInTheDocument();
    expect(continueButton).not.toBeDisabled();
  });

  it('should call handleDeleteRequest when Discard & Start Over is clicked', async () => {
    const { getByText } = render(<TestComponent />);

    const discardButton = getByText('Discard & Start Over');
    userEvent.click(discardButton);

    await waitFor(() => {
      expect(mutationSpy).toHaveGraphqlOperation(
        'DeleteAdditionalSalaryRequest',
        {
          id: 'request-1',
        },
      );
      expect(mockEnqueue).toHaveBeenCalledWith(
        'Additional Salary Request discarded successfully.',
        { variant: 'success' },
      );
    });
  });

  it('catches a failed Discard & Start Over', async () => {
    const { getByRole } = render(<TestComponent deleteFails />);

    userEvent.click(getByRole('button', { name: 'Discard & Start Over' }));

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'DeleteAdditionalSalaryRequest',
        { id: 'request-1' },
      ),
    );
    // Jest fails the test on an unhandled rejection, so give the rejected
    // delete time to surface before the test ends
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(mockEnqueue).not.toHaveBeenCalledWith(
      'Additional Salary Request discarded successfully.',
      expect.anything(),
    );
  });

  describe('isSpouse=true', () => {
    it('renders "Switch back to" link text when isSpouse is true', async () => {
      const { findByText } = render(<TestComponent withSpouse isSpouse />);

      expect(await findByText('Switch back to John')).toBeInTheDocument();
    });

    it('generates correct link URL without isSpouse query param', async () => {
      const { findByRole } = render(<TestComponent withSpouse isSpouse />);

      const link = await findByRole('link', {
        name: /Switch back to John/,
      });
      expect(link).toHaveAttribute(
        'href',
        '/accountLists/account-list-1/hrTools/additionalSalaryRequest',
      );
    });
  });
});
