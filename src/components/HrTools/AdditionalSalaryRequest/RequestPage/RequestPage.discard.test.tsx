import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormikProvider, useFormik } from 'formik';
import { SnackbarProvider } from 'notistack';
import * as yup from 'yup';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import i18n from 'src/lib/i18n';
import { amount, phoneNumber } from 'src/lib/yupHelpers';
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

const mockHandleDeleteRequest = jest.fn();

const mockContextValue = {
  staffAccountId: 'staff-account-1',
  staffAccountIdLoading: false,
  steps: [
    { title: 'About this Form', completed: true, active: false },
    { title: 'Complete the Form', completed: false, active: true },
    { title: 'Receipt', completed: false, active: false },
  ],
  // Discard only shows on a form page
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
  handleDeleteRequest: mockHandleDeleteRequest,
  requestId: 'test-request-id',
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
} as unknown as ReturnType<typeof useAdditionalSalaryRequest>;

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

const TestFormikWrapper: React.FC<{ children: React.ReactNode }> = ({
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
          <TestFormikWrapper>
            <RequestPage />
          </TestFormikWrapper>
        </GqlMockedProvider>
      </TestRouter>
    </SnackbarProvider>
  </ThemeProvider>
);

// Jest fails the test on an unhandled rejection, so give a rejected delete
// time to surface before the test ends
const flushRejections = () => new Promise((resolve) => setTimeout(resolve, 50));

const discard = async (findByRole: ReturnType<typeof render>['findByRole']) => {
  userEvent.click(await findByRole('button', { name: 'Discard' }));
  userEvent.click(await findByRole('button', { name: 'Yes, Discard' }));
};

describe('RequestPage discard', () => {
  beforeEach(() => {
    mockUseAdditionalSalaryRequest.mockReturnValue(mockContextValue);
  });

  it('deletes the request when discard is confirmed', async () => {
    mockHandleDeleteRequest.mockResolvedValue(undefined);
    const { findByRole } = render(<TestComponent />);

    await discard(findByRole);

    await waitFor(() =>
      expect(mockHandleDeleteRequest).toHaveBeenCalledWith(
        'test-request-id',
        false,
      ),
    );
    expect(mockHandleDeleteRequest).toHaveBeenCalledTimes(1);
  });

  it('catches a failed discard', async () => {
    mockHandleDeleteRequest.mockRejectedValue(new Error('Delete failed'));
    const { findByRole } = render(<TestComponent />);

    await discard(findByRole);

    await waitFor(() =>
      expect(mockHandleDeleteRequest).toHaveBeenCalledWith(
        'test-request-id',
        false,
      ),
    );
    await flushRejections();
  });
});
