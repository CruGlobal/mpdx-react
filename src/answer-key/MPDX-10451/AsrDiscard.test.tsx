import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormikProvider, useFormik } from 'formik';
import { SnackbarProvider } from 'notistack';
import * as yup from 'yup';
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
import i18n from 'src/lib/i18n';
import { amount, phoneNumber } from 'src/lib/yupHelpers';
import theme from 'src/theme';

// Jest reports each rejected promise left unhandled as a test failure, so the
// failing-discard test passing proves the failed delete was caught.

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

const handleDeleteRequest = jest.fn();

const contextValue = {
  staffAccountId: 'staff-account-1',
  staffAccountIdLoading: false,
  steps: [
    { title: 'About this Form', completed: true, active: false },
    { title: 'Complete the Form', completed: false, active: true },
    { title: 'Receipt', completed: false, active: false },
  ],
  // A form page, where Discard shows
  currentIndex: 1,
  currentStep: AdditionalSalaryRequestSectionEnum.CompleteForm,
  handleNextStep: jest.fn(),
  handlePreviousStep: jest.fn(),
  goToStep: jest.fn(),
  isDrawerOpen: true,
  toggleDrawer: jest.fn(),
  requestData: null,
  requestError: undefined,
  pageType: PageEnum.New,
  setPageType: jest.fn(),
  pendingPrint: false,
  setPendingPrint: jest.fn(),
  handleDeleteRequest,
  requestId: 'request-1',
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
  isNewAsr: true,
  setIsNewAsr: jest.fn(),
  isSpouse: false,
  hasSpouse: false,
  fieldConfig: getFieldConfig(i18n.t),
};

const validationSchema = yup.object({
  ...Object.fromEntries(
    getFieldConfig(i18n.t).map(({ key, label }) => [
      key,
      amount(label, (key: string) => key),
    ]),
  ),
  phoneNumber: phoneNumber(i18n.t).required(),
  emailAddress: yup.string().required().email(),
  totalAdditionalSalaryRequested: yup.number(),
  additionalInfo: yup.string(),
  electionType403b: yup.string().required(),
});

const FormikWrapper: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const formik = useFormik({
    initialValues: defaultCompleteFormValues,
    validationSchema,
    onSubmit: jest.fn(),
  });

  // Autosave fields read the schema from the Formik context
  return (
    <FormikProvider value={{ ...formik, validationSchema }}>
      {children}
    </FormikProvider>
  );
};

const TestComponent: React.FC = () => (
  <ThemeProvider theme={theme}>
    <SnackbarProvider>
      <TestRouter
        router={{ query: { accountListId: 'account-list-1' }, isReady: true }}
      >
        <GqlMockedProvider>
          <FormikWrapper>
            <RequestPage />
          </FormikWrapper>
        </GqlMockedProvider>
      </TestRouter>
    </SnackbarProvider>
  </ThemeProvider>
);

// Let the rejected delete settle so an unhandled rejection would surface
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

const discard = async (findByRole: ReturnType<typeof render>['findByRole']) => {
  userEvent.click(await findByRole('button', { name: /discard/i }));
  userEvent.click(await findByRole('button', { name: /yes, discard/i }));
};

describe('MPDX-10451 ASR discard', () => {
  beforeEach(() => {
    handleDeleteRequest.mockReset();
    mockUseAdditionalSalaryRequest.mockReturnValue(contextValue as never);
  });

  it('catches a failed discard', async () => {
    handleDeleteRequest.mockRejectedValue(new Error('Delete failed'));
    const { findByRole } = render(<TestComponent />);

    await discard(findByRole);

    await waitFor(() =>
      expect(handleDeleteRequest).toHaveBeenCalledWith('request-1', false),
    );
    await settle();
  });

  it('discards the request', async () => {
    handleDeleteRequest.mockResolvedValue(undefined);
    const { findByRole } = render(<TestComponent />);

    await discard(findByRole);

    await waitFor(() =>
      expect(handleDeleteRequest).toHaveBeenCalledWith('request-1', false),
    );
  });
});
