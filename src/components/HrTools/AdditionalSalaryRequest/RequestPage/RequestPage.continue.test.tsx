import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormikProvider, useFormik } from 'formik';
import { GraphQLError } from 'graphql';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { AsrStatusEnum } from 'src/graphql/types.generated';
import i18n from 'src/lib/i18n';
import theme from 'src/theme';
import { PageEnum } from '../../Shared/CalculationReports/Shared/sharedTypes';
import { AdditionalSalaryRequestSectionEnum } from '../AdditionalSalaryRequestHelper';
import {
  getFieldConfig,
  useAdditionalSalaryRequest,
} from '../Shared/AdditionalSalaryRequestContext';
import { defaultCompleteFormValues } from '../Shared/CompleteForm.mock';
import { RequestPage } from './RequestPage';

jest.mock('../Shared/AdditionalSalaryRequestContext', () => ({
  ...jest.requireActual('../Shared/AdditionalSalaryRequestContext'),
  useAdditionalSalaryRequest: jest.fn(),
}));

const mockUseAdditionalSalaryRequest =
  useAdditionalSalaryRequest as jest.MockedFunction<
    typeof useAdditionalSalaryRequest
  >;

const mutationSpy = jest.fn();
const handleNextStep = jest.fn();
const setPageType = jest.fn();
const setIsNewAsr = jest.fn();

const contextValue = {
  staffAccountId: 'staff-account-1',
  steps: [
    { title: 'About this Form', completed: false, active: true },
    { title: 'Complete the Form', completed: false, active: false },
    { title: 'Receipt', completed: false, active: false },
  ],
  currentIndex: 0,
  currentStep: AdditionalSalaryRequestSectionEnum.AboutForm,
  handleNextStep,
  handlePreviousStep: jest.fn(),
  isDrawerOpen: true,
  toggleDrawer: jest.fn(),
  pageType: PageEnum.New,
  setPageType,
  user: { staffInfo: { emailAddress: 'john.doe@example.com' } },
  trackMutation: jest.fn((promise) => promise),
  setIsNewAsr,
  isSpouse: false,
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

const TestComponent: React.FC = () => (
  <ThemeProvider theme={theme}>
    <SnackbarProvider>
      <TestRouter
        router={{ query: { accountListId: 'account-list-1' }, isReady: true }}
      >
        <GqlMockedProvider
          mocks={{
            CreateAdditionalSalaryRequest: {
              createAdditionalSalaryRequest: () => {
                throw new GraphQLError('Server error');
              },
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

const createCalls = () =>
  mutationSpy.mock.calls.filter(
    ([{ operation }]) =>
      operation.operationName === 'CreateAdditionalSalaryRequest',
  );

describe('RequestPage Continue when creating the request fails', () => {
  it.each([
    { label: 'no request yet', latestAdditionalSalaryRequest: null },
    {
      label: 'an Approved and Paid request',
      latestAdditionalSalaryRequest: {
        id: 'old-request',
        status: AsrStatusEnum.ApprovedAndPaid,
        calculations: { currentSalaryCap: 0, combinedCap: 0 },
      },
    },
  ])(
    'stays on the first step with $label so the user can try again',
    async ({ latestAdditionalSalaryRequest }) => {
      mockUseAdditionalSalaryRequest.mockReturnValue({
        ...contextValue,
        requestData: { latestAdditionalSalaryRequest },
      } as unknown as ReturnType<typeof useAdditionalSalaryRequest>);

      const { getByRole, getAllByText, findByText } = render(<TestComponent />);

      const continueButton = getByRole('button', { name: 'Continue' });
      userEvent.click(continueButton);

      expect(await findByText(errorMessage)).toBeInTheDocument();
      expect(handleNextStep).not.toHaveBeenCalled();
      expect(setPageType).not.toHaveBeenCalled();
      expect(setIsNewAsr).not.toHaveBeenCalled();

      // The button comes back so a second try sends the mutation again
      await waitFor(() => expect(continueButton).toBeEnabled());
      userEvent.click(continueButton);
      await waitFor(() => expect(getAllByText(errorMessage)).toHaveLength(2));
      expect(createCalls()).toHaveLength(2);
      expect(handleNextStep).not.toHaveBeenCalled();
    },
  );
});
