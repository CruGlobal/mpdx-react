import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormikProvider, useFormik } from 'formik';
import { GraphQLError } from 'graphql';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { AdditionalSalaryRequestSectionEnum } from 'src/components/HrTools/AdditionalSalaryRequest/AdditionalSalaryRequestHelper';
import { RequestPage } from 'src/components/HrTools/AdditionalSalaryRequest/RequestPage/RequestPage';
import {
  getFieldConfig,
  useAdditionalSalaryRequest,
} from 'src/components/HrTools/AdditionalSalaryRequest/Shared/AdditionalSalaryRequestContext';
import { defaultCompleteFormValues } from 'src/components/HrTools/AdditionalSalaryRequest/Shared/CompleteForm.mock';
import { PageEnum } from 'src/components/HrTools/Shared/CalculationReports/Shared/sharedTypes';
import { AsrStatusEnum } from 'src/graphql/types.generated';
import i18n from 'src/lib/i18n';
import theme from 'src/theme';

const mockEnqueue = jest.fn();
jest.mock('notistack', () => ({
  ...jest.requireActual('notistack'),
  useSnackbar: () => ({ enqueueSnackbar: mockEnqueue }),
}));

jest.mock(
  'src/components/HrTools/AdditionalSalaryRequest/Shared/AdditionalSalaryRequestContext',
  () => ({
    ...jest.requireActual(
      'src/components/HrTools/AdditionalSalaryRequest/Shared/AdditionalSalaryRequestContext',
    ),
    useAdditionalSalaryRequest: jest.fn(),
  }),
);

const mockUseAdditionalSalaryRequest =
  useAdditionalSalaryRequest as jest.MockedFunction<
    typeof useAdditionalSalaryRequest
  >;

const handleNextStep = jest.fn();
const setPageType = jest.fn();
const setIsNewAsr = jest.fn();
const mutationSpy = jest.fn();

const contextValue = {
  staffAccountId: 'staff-account-1',
  staffAccountIdLoading: false,
  steps: [
    { title: 'About this Form', completed: false, active: true },
    { title: 'Complete the Form', completed: false, active: false },
    { title: 'Receipt', completed: false, active: false },
  ],
  currentIndex: 0,
  currentStep: AdditionalSalaryRequestSectionEnum.AboutForm,
  handleNextStep,
  handlePreviousStep: jest.fn(),
  goToStep: jest.fn(),
  isDrawerOpen: true,
  toggleDrawer: jest.fn(),
  // No request yet, so Continue creates one
  requestData: { latestAdditionalSalaryRequest: null },
  requestError: undefined,
  pageType: PageEnum.New,
  setPageType,
  pendingPrint: false,
  setPendingPrint: jest.fn(),
  handleDeleteRequest: jest.fn(),
  requestId: undefined,
  user: {
    id: '1',
    staffInfo: {
      id: 'staff-1',
      firstName: 'John',
      lastName: 'Doe',
      preferredName: 'Doe, John',
      personNumber: '00123456',
      emailAddress: 'john.doe@example.com',
    },
  },
  spouse: undefined,
  salaryInfo: undefined,
  isInternational: false,
  isMutating: false,
  trackMutation: jest.fn((promise) => promise),
  traditional403bPercentage: 0,
  roth403bPercentage: 0,
  isNewAsr: false,
  setIsNewAsr,
  isSpouse: false,
  hasSpouse: false,
  fieldConfig: getFieldConfig(i18n.t),
};

const FormikWrapper: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const formik = useFormik({
    initialValues: defaultCompleteFormValues,
    onSubmit: jest.fn(),
  });

  return <FormikProvider value={formik}>{children}</FormikProvider>;
};

const TestComponent: React.FC<{ createFails: boolean }> = ({ createFails }) => (
  <ThemeProvider theme={theme}>
    <SnackbarProvider>
      <TestRouter
        router={{ query: { accountListId: 'account-list-1' }, isReady: true }}
      >
        <GqlMockedProvider
          mocks={{
            CreateAdditionalSalaryRequest: {
              createAdditionalSalaryRequest: createFails
                ? () => {
                    throw new GraphQLError('Server error');
                  }
                : { additionalSalaryRequest: { id: 'new-request-id' } },
            },
          }}
          onCall={mutationSpy}
        >
          <FormikWrapper>
            <RequestPage />
          </FormikWrapper>
        </GqlMockedProvider>
      </TestRouter>
    </SnackbarProvider>
  </ThemeProvider>
);

const errorMessage = "We couldn't start your request. Please try again.";

describe('MPDX-10394 ASR Continue when creating the request fails', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAdditionalSalaryRequest.mockReturnValue(
      contextValue as unknown as ReturnType<typeof useAdditionalSalaryRequest>,
    );
  });

  // Criterion 4. Jest fails the test if the rejection is left unhandled.
  it.each([
    { name: 'no request yet', latestAdditionalSalaryRequest: null },
    {
      name: 'the latest request is Approved and Paid',
      latestAdditionalSalaryRequest: {
        id: 'old-request',
        status: AsrStatusEnum.ApprovedAndPaid,
        calculations: {
          currentSalaryCap: 0,
          combinedCap: 0,
          approvalThreshold: 0,
          ytdAsrAmount: 0,
        },
        spouseCalculations: null,
        progressiveApprovalTier: null,
        progressiveApprovalTierReason: null,
      },
    },
  ])(
    'stays on the first step and says the request could not be started ($name)',
    async ({ latestAdditionalSalaryRequest }) => {
      mockUseAdditionalSalaryRequest.mockReturnValue({
        ...contextValue,
        requestData: { latestAdditionalSalaryRequest },
      } as unknown as ReturnType<typeof useAdditionalSalaryRequest>);
      const { getByRole } = render(<TestComponent createFails />);

      userEvent.click(getByRole('button', { name: /continue/i }));

      await waitFor(() =>
        expect(mockEnqueue).toHaveBeenCalledWith(errorMessage, {
          variant: 'error',
        }),
      );
      expect(mutationSpy).toHaveGraphqlOperation(
        'CreateAdditionalSalaryRequest',
      );
      expect(handleNextStep).not.toHaveBeenCalled();
      expect(setPageType).not.toHaveBeenCalled();
      expect(setIsNewAsr).not.toHaveBeenCalled();
    },
  );

  // Criterion 5
  it('moves on with no error when creating the request works', async () => {
    const { getByRole } = render(<TestComponent createFails={false} />);

    userEvent.click(getByRole('button', { name: /continue/i }));

    await waitFor(() => expect(handleNextStep).toHaveBeenCalled());
    expect(setPageType).toHaveBeenCalledWith(PageEnum.New);
    expect(setIsNewAsr).toHaveBeenCalledWith(true);
    expect(mockEnqueue).not.toHaveBeenCalledWith(
      errorMessage,
      expect.anything(),
    );
  });
});
