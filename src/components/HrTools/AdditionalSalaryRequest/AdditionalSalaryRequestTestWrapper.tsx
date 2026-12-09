import { ThemeProvider } from '@emotion/react';
import { FormikProvider, useFormik } from 'formik';
import { SnackbarProvider } from 'notistack';
import { I18nextProvider } from 'react-i18next';
import * as yup from 'yup';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { PageEnum } from 'src/components/HrTools/Shared/CalculationReports/Shared/sharedTypes';
import { ElectionType403bEnum } from 'src/graphql/types.generated';
import i18n from 'src/lib/i18n';
import { amount, phoneNumber } from 'src/lib/yupHelpers';
import theme from 'src/theme';
import { CompleteFormValues } from './AdditionalSalaryRequest';
import {
  AdditionalSalaryRequestProvider,
  getFieldConfig,
} from './Shared/AdditionalSalaryRequestContext';
import { getTotal } from './Shared/Helper/getTotal';

interface AdditionalSalaryRequestTestWrapperProps {
  children?: React.ReactNode;
  initialValues?: CompleteFormValues;
  pageType?: PageEnum;
  traditionalDeductionPercentage?: number;
  rothDeductionPercentage?: number;
  onCall?: jest.Mock;
  mockPush?: jest.Mock;
  // False means 12/29 through February, when current-year backpay is off
  currentYearBackpayAllowed?: boolean;
  asrYear?: number;
}

const defaultInitialValues: CompleteFormValues = {
  currentYearSalaryNotReceived: '0',
  previousYearSalaryNotReceived: '0',
  additionalSalaryWithinMax: '0',
  adoption: '0',
  counselingNonMedical: '0',
  healthcareExpensesExceedingLimit: '0',
  babysittingMinistryEvents: '0',
  childrenMinistryTripExpenses: '0',
  childrenCollegeEducation: '0',
  nonCollegePrivateSchool: '0',
  movingExpense: '0',
  seminary: '0',
  housingDownPayment: '0',
  autoPurchase: '0',
  expensesNotApprovedWithin90Days: '0',
  electionType403b: ElectionType403bEnum.None,
  phoneNumber: '',
  emailAddress: '',
  totalAdditionalSalaryRequested: '0',
  additionalInfo: '',
};

const textFields = ['phoneNumber', 'emailAddress', 'additionalInfo'];

// The API returns amounts as numbers, so parse every field but the text ones
const toMockValue = (key: string, value: unknown) => {
  if (typeof value !== 'string' || textFields.includes(key)) {
    return value;
  }
  return parseFloat(value) || 0;
};

const validationSchema = yup.object({
  ...Object.fromEntries(
    getFieldConfig(i18n.t).map(({ key, label }) => [
      key,
      amount(label, (key: string) => key),
    ]),
  ),
  phoneNumber: phoneNumber(i18n.t).required(
    i18n.t('Phone Number is required.'),
  ),
  emailAddress: yup
    .string()
    .required('Email address is required')
    .email('Please enter a valid email address'),
  totalAdditionalSalaryRequested: yup
    .number()
    .test(
      'total-above-zero',
      'Enter an amount in at least one category before submitting.',
      function () {
        return getTotal(this.parent as CompleteFormValues) > 0;
      },
    )
    .test(
      'total-within-remaining-allowable-salary',
      'Exceeds account balance plus deficit limit.',
      function (value) {
        const individualCap = 17500.0;
        return (value || 0) <= individualCap;
      },
    ),
  additionalInfo: yup.string(),
  electionType403b: yup
    .string()
    .required('Please select how you would like to contribute to your 403(b).'),
});

const TestFormikWrapper: React.FC<{
  children: React.ReactNode;
  initialValues?: CompleteFormValues;
}> = ({ children, initialValues }) => {
  const formik = useFormik<CompleteFormValues>({
    initialValues: initialValues || defaultInitialValues,
    validationSchema,
    onSubmit: () => {},
    enableReinitialize: true,
    validateOnMount: true,
  });

  // Add validationSchema to formik context so autosave fields can access it
  const formikWithSchema = { ...formik, validationSchema };

  return <FormikProvider value={formikWithSchema}>{children}</FormikProvider>;
};

export const AdditionalSalaryRequestTestWrapper: React.FC<
  AdditionalSalaryRequestTestWrapperProps
> = ({
  children,
  initialValues,
  pageType = PageEnum.New,
  traditionalDeductionPercentage = 0,
  rothDeductionPercentage = 0,
  onCall,
  mockPush,
  currentYearBackpayAllowed = true,
  asrYear = 2020,
}) => {
  const requestValues = initialValues || defaultInitialValues;

  return (
    <ThemeProvider theme={theme}>
      <SnackbarProvider>
        <I18nextProvider i18n={i18n}>
          <TestRouter
            router={{
              query: {
                accountListId: 'account-list-1',
              },
              push: mockPush,
            }}
          >
            <GqlMockedProvider
              mocks={{
                AdditionalSalaryRequest: {
                  latestAdditionalSalaryRequest: {
                    id: 'test-request-id',
                    ...Object.fromEntries(
                      Object.entries(requestValues).map(([key, value]) => [
                        key,
                        toMockValue(key, value),
                      ]),
                    ),
                    electionType403b: ElectionType403bEnum.None,
                    currentYearBackpayAllowed,
                    asrYear,
                  },
                },
                Hcm: {
                  hcm: [
                    {
                      id: 'hcm-1',
                      fourOThreeB: {
                        currentTaxDeferredContributionPercentage:
                          traditionalDeductionPercentage,
                        currentRothContributionPercentage:
                          rothDeductionPercentage,
                      },
                    },
                  ],
                },
              }}
              onCall={onCall}
            >
              <AdditionalSalaryRequestProvider
                requestId="test-request-id"
                initialPageType={pageType}
              >
                <TestFormikWrapper initialValues={initialValues}>
                  {children}
                </TestFormikWrapper>
              </AdditionalSalaryRequestProvider>
            </GqlMockedProvider>
          </TestRouter>
        </I18nextProvider>
      </SnackbarProvider>
    </ThemeProvider>
  );
};
