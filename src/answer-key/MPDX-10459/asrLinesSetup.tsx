import { ThemeProvider } from '@mui/material/styles';
import { render, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormikProvider } from 'formik';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import AdditionalSalaryRequestPage from 'pages/accountLists/[accountListId]/hrTools/additionalSalaryRequest/index.page';
import { AdditionalSalaryRequest as CompleteFormCard } from 'src/components/HrTools/AdditionalSalaryRequest/CompleteForm/AdditionalSalaryRequest/AdditionalSalaryRequest';
import { useAdditionalSalaryRequestForm } from 'src/components/HrTools/AdditionalSalaryRequest/Shared/useAdditionalSalaryRequestForm';
import {
  AsrStatusEnum,
  UsStaffGroupEnum,
  UserTypeEnum,
} from 'src/graphql/types.generated';
import theme from 'src/theme';

export const privateSchool = 'Non-College Private School Expenses';
export const graduateStudies = 'Approved Graduate Studies';
export const settlingIn = 'Settling-in expenses/moving';

export const internationalLines: Array<string | RegExp> = [
  /^Current year's .*salary not received due to inadequate support$/,
  /^Previous year's .*salary not received due to inadequate support$/,
  'Additional salary not exceeding your Maximum Allowable Salary level',
  'Adoption',
  'Counseling that is not for the treatment of a medical condition',
  'Healthcare expenses that exceed the annual reimbursable limit',
  'Babysitting for ministry meetings, training, and retreats',
  "Children's expenses on a ministry trip",
  "Children's college education",
  privateSchool,
  graduateStudies,
  'Housing Down Payment',
  'Auto purchase',
  settlingIn,
  'Reimbursable expenses that were not approved within 90 days',
];

export const usLines: Array<string | RegExp> = [
  /^Current year's .*salary not received due to inadequate support$/,
  /^Previous year's .*salary not received due to inadequate support$/,
  'Additional salary not exceeding your Maximum Allowable Salary level',
  'Adoption',
  'Counseling that is not for the treatment of a medical condition',
  'Healthcare expenses that exceed the annual reimbursable limit',
  'Babysitting for ministry meetings, training, and retreats',
  "Children's expenses on a ministry trip",
  "Children's college education",
  'Moving Expense',
  'Seminary',
  'Housing Down Payment',
  'Auto purchase',
  'Reimbursable expenses that were not approved within 90 days',
];

export const mutationSpy = jest.fn();
export const saved = { done: false };
beforeEach(() => {
  saved.done = false;
});

export const makeRequest = (
  overrides: Record<string, number> = {},
  status: AsrStatusEnum = AsrStatusEnum.InProgress,
) => {
  const amounts = {
    currentYearSalaryNotReceived: 0,
    previousYearSalaryNotReceived: 0,
    additionalSalaryWithinMax: 100,
    adoption: 0,
    counselingNonMedical: 0,
    healthcareExpensesExceedingLimit: 0,
    babysittingMinistryEvents: 0,
    childrenMinistryTripExpenses: 0,
    childrenCollegeEducation: 0,
    nonCollegePrivateSchool: 0,
    movingExpense: 0,
    seminary: 0,
    housingDownPayment: 0,
    autoPurchase: 0,
    expensesNotApprovedWithin90Days: 0,
    ...overrides,
  };
  return {
    id: 'asr-1',
    status,
    currentYearBackpayAllowed: true,
    asrYear: 2026,
    phoneNumber: '4075551234',
    emailAddress: 'staff@cru.org',
    ...amounts,
    totalAdditionalSalaryRequested: Object.values(amounts).reduce(
      (sum, value) => sum + value,
      0,
    ),
    additionalInfo: '',
    progressiveApprovalTierReason: null,
    calculations: {
      currentSalaryCap: 10000000,
      combinedCap: 20000000,
      staffAccountBalance: 10000000,
      staffAccountDeficitLimit: 0,
      availableStaffAccountBalance: 10000000,
      remainingAllowableSalary: 10000000,
      approvalThreshold: 10000000,
      unpaidHouseholdAsrAmount: 0,
      unpaidHouseholdAsrs: [],
    },
  };
};

export type Request = ReturnType<typeof makeRequest>;

export const hcmPerson = (isInternational: boolean) => ({
  asrEit: { asrEligibility: true },
  staffInfo: { isInternational },
});

export const mocks = (
  request: Request,
  hcm: Array<ReturnType<typeof hcmPerson>>,
  savedRequest?: Partial<Request>,
) => ({
  GetUser: {
    user: {
      userType: UserTypeEnum.UsStaff,
      usStaffGroup: UsStaffGroupEnum.SeniorStaff,
      staffAccountId: 'account-list-1',
    },
  },
  Hcm: { hcm },
  SalaryInfo: {
    salaryInfo: {
      maxAdoptionInt: 30000,
      maxAdoptionUss: 25000,
      maxCollegeInt: 22000,
      maxCollegeUss: 21000,
      maxHousingDownPaymentInt: 60000,
      maxHousingDownPaymentUss: 50000,
      maxAutoPurchaseInt: 26000,
      maxAutoPurchaseUss: 25000,
    },
  },
  AdditionalSalaryRequest: {
    latestAdditionalSalaryRequest: (() =>
      saved.done && savedRequest
        ? { ...request, ...savedRequest }
        : request) as never,
  },
  ...(savedRequest && {
    UpdateAdditionalSalaryRequest: {
      updateAdditionalSalaryRequest: (() => {
        saved.done = true;
        return { additionalSalaryRequest: { ...request, ...savedRequest } };
      }) as never,
    },
  }),
});

export interface RenderOptions {
  isInternational?: boolean;
  hcm?: Array<ReturnType<typeof hcmPerson>>;
  isSpouse?: boolean;
  savedRequest?: Partial<Request>;
}

export const renderPage = (
  request: Request,
  {
    isInternational = false,
    hcm,
    isSpouse = false,
    savedRequest,
  }: RenderOptions = {},
) =>
  render(
    <ThemeProvider theme={theme}>
      <SnackbarProvider>
        <TestRouter
          router={{
            query: {
              accountListId: 'account-list-1',
              ...(isSpouse && { isSpouse: 'true' }),
            },
          }}
        >
          <GqlMockedProvider
            mocks={mocks(
              request,
              hcm ?? [hcmPerson(isInternational)],
              savedRequest,
            )}
            onCall={mutationSpy}
          >
            <AdditionalSalaryRequestPage />
          </GqlMockedProvider>
        </TestRouter>
      </SnackbarProvider>
    </ThemeProvider>,
  );

// Opens the Complete the Form step and waits for the category table
export const openForm = async (utils: ReturnType<typeof renderPage>) => {
  userEvent.click(await utils.findByRole('button', { name: /continue/i }));
  await utils.findByRole('textbox', { name: 'Adoption' });
};

// The category inputs in the table, top to bottom, by their names
export const lineNames = (utils: ReturnType<typeof renderPage>) => {
  const table = utils
    .getByRole('columnheader', { name: 'Category' })
    .closest('table') as HTMLElement;
  return within(table)
    .getAllByRole('textbox')
    .map((input) => input.getAttribute('aria-label') ?? '');
};

export const expectLines = (
  names: string[],
  expected: Array<string | RegExp>,
) => {
  expect(names).toHaveLength(expected.length);
  expected.forEach((line, index) => {
    if (typeof line === 'string') {
      expect(names[index]).toBe(line);
    } else {
      expect(names[index]).toMatch(line);
    }
  });
};

export const total = (utils: ReturnType<typeof renderPage>) =>
  utils.getByTestId('total-amount');

export const ViewForm: React.FC = () => {
  const formik = useAdditionalSalaryRequestForm();
  return (
    <FormikProvider value={formik}>
      <CompleteFormCard />
    </FormikProvider>
  );
};
