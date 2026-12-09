import { ThemeProvider } from '@mui/material/styles';
import { act, render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormikProvider } from 'formik';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import {
  afterTestResizeObserver,
  beforeTestResizeObserver,
} from '__tests__/util/windowResizeObserver';
import AdditionalSalaryRequestPage from 'pages/accountLists/[accountListId]/hrTools/additionalSalaryRequest/index.page';
import { AdditionalSalaryRequest as CompleteFormCard } from 'src/components/HrTools/AdditionalSalaryRequest/CompleteForm/AdditionalSalaryRequest/AdditionalSalaryRequest';
import { AdditionalSalaryRequestProvider } from 'src/components/HrTools/AdditionalSalaryRequest/Shared/AdditionalSalaryRequestContext';
import { useAdditionalSalaryRequestForm } from 'src/components/HrTools/AdditionalSalaryRequest/Shared/useAdditionalSalaryRequestForm';
import { PageEnum } from 'src/components/HrTools/Shared/CalculationReports/Shared/sharedTypes';
import {
  AsrStatusEnum,
  UsStaffGroupEnum,
  UserTypeEnum,
} from 'src/graphql/types.generated';
import theme from 'src/theme';

const privateSchool = 'Non-College Private School Expenses';
const graduateStudies = 'Approved Graduate Studies';
const settlingIn = 'Settling-in expenses/moving';

const internationalLines: Array<string | RegExp> = [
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

const usLines: Array<string | RegExp> = [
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

const mutationSpy = jest.fn();

const makeRequest = (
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

type Request = ReturnType<typeof makeRequest>;

const hcmPerson = (isInternational: boolean) => ({
  asrEit: { asrEligibility: true },
  staffInfo: { isInternational },
});

const mocks = (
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
    latestAdditionalSalaryRequest: request,
  },
  // What the server sends back after an autosave
  ...(savedRequest && {
    UpdateAdditionalSalaryRequest: {
      updateAdditionalSalaryRequest: {
        additionalSalaryRequest: { ...request, ...savedRequest },
      },
    },
  }),
});

interface RenderOptions {
  isInternational?: boolean;
  hcm?: Array<ReturnType<typeof hcmPerson>>;
  isSpouse?: boolean;
  savedRequest?: Partial<Request>;
}

const renderPage = (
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
const openForm = async (utils: ReturnType<typeof renderPage>) => {
  userEvent.click(await utils.findByRole('button', { name: /continue/i }));
  await utils.findByRole('textbox', { name: 'Adoption' });
};

// The category inputs in the table, top to bottom, by their names
const lineNames = (utils: ReturnType<typeof renderPage>) => {
  const table = utils
    .getByRole('columnheader', { name: 'Category' })
    .closest('table') as HTMLElement;
  return within(table)
    .getAllByRole('textbox')
    .map((input) => input.getAttribute('aria-label') ?? '');
};

const expectLines = (names: string[], expected: Array<string | RegExp>) => {
  expect(names).toHaveLength(expected.length);
  expected.forEach((line, index) => {
    if (typeof line === 'string') {
      expect(names[index]).toBe(line);
    } else {
      expect(names[index]).toMatch(line);
    }
  });
};

const total = (utils: ReturnType<typeof renderPage>) =>
  utils.getByTestId('total-amount');

const ViewForm: React.FC = () => {
  const formik = useAdditionalSalaryRequestForm();
  return (
    <FormikProvider value={formik}>
      <CompleteFormCard />
    </FormikProvider>
  );
};

describe('MPDX-10459 International ASR lines', () => {
  beforeEach(() => {
    beforeTestResizeObserver();
  });

  afterEach(() => {
    afterTestResizeObserver();
  });

  describe('international staff', () => {
    it('shows the private school line right after college (1)', async () => {
      const utils = renderPage(makeRequest(), { isInternational: true });
      await openForm(utils);

      await waitFor(() =>
        expect(
          utils.getByRole('textbox', { name: privateSchool }),
        ).toBeInTheDocument(),
      );
      const names = lineNames(utils);
      expect(names.indexOf(privateSchool)).toBe(
        names.indexOf("Children's college education") + 1,
      );
    });

    it('shows Approved Graduate Studies and no Seminary (2)', async () => {
      const utils = renderPage(makeRequest(), { isInternational: true });
      await openForm(utils);

      expect(
        await utils.findByRole('textbox', { name: graduateStudies }),
      ).toBeInTheDocument();
      expect(
        utils.queryByRole('textbox', { name: 'Seminary' }),
      ).not.toBeInTheDocument();
      expect(utils.queryByText('Seminary')).not.toBeInTheDocument();
      expect(
        utils.queryByText('For full-time seminary staff'),
      ).not.toBeInTheDocument();
    });

    it('shows Settling-in and no Moving Expense (3)', async () => {
      const utils = renderPage(makeRequest(), { isInternational: true });
      await openForm(utils);

      expect(
        await utils.findByRole('textbox', { name: settlingIn }),
      ).toBeInTheDocument();
      expect(
        utils.queryByRole('textbox', { name: 'Moving Expense' }),
      ).not.toBeInTheDocument();
      expect(utils.queryByText('Moving Expense')).not.toBeInTheDocument();
    });

    it("shows the 15 lines in the International form's order (4)", async () => {
      const utils = renderPage(makeRequest(), { isInternational: true });
      await openForm(utils);

      await waitFor(() => expectLines(lineNames(utils), internationalLines));
      expect(lineNames(utils)).toHaveLength(15);
    });

    it('saves a private school amount and adds it to the total (7)', async () => {
      const utils = renderPage(makeRequest(), { isInternational: true });
      await openForm(utils);
      await waitFor(() => expect(total(utils)).toHaveTextContent('$100'));

      const input = await utils.findByRole('textbox', { name: privateSchool });
      userEvent.clear(input);
      userEvent.type(input, '500');
      userEvent.tab();

      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation(
          'UpdateAdditionalSalaryRequest',
          {
            id: 'asr-1',
            attributes: { nonCollegePrivateSchool: 500 },
          },
        ),
      );
      await waitFor(() => expect(total(utils)).toHaveTextContent('$600'));
    });

    it('flags Adoption over the international maximum by name (9)', async () => {
      const utils = renderPage(makeRequest({ adoption: 30001 }), {
        isInternational: true,
      });
      await openForm(utils);

      userEvent.click(await utils.findByRole('button', { name: /submit/i }));

      expect(
        await utils.findByText(
          'The following fields exceed their limits: Adoption',
        ),
      ).toBeInTheDocument();
    });

    it('keeps Adoption under the international maximum free of a limit error (9)', async () => {
      // $27,000 is over the US maximum but under the international one
      const utils = renderPage(makeRequest({ adoption: 27000 }), {
        isInternational: true,
      });
      await openForm(utils);

      userEvent.click(await utils.findByRole('button', { name: /submit/i }));

      expect(await utils.findByRole('dialog')).toBeInTheDocument();
      expect(utils.queryByText(/exceed their limits/)).not.toBeInTheDocument();
    });

    it('puts no maximum on Graduate Studies or private school (9)', async () => {
      const utils = renderPage(
        makeRequest({ seminary: 999999, nonCollegePrivateSchool: 999999 }),
        { isInternational: true },
      );
      await openForm(utils);

      userEvent.click(await utils.findByRole('button', { name: /submit/i }));

      expect(await utils.findByRole('dialog')).toBeInTheDocument();
      expect(utils.queryByText(/exceed their limits/)).not.toBeInTheDocument();
      expect(utils.queryByText(/Exceeds .* limit/)).not.toBeInTheDocument();
    });

    it('names Graduate Studies in a below-zero error (9)', async () => {
      const utils = renderPage(makeRequest(), { isInternational: true });
      await openForm(utils);

      const input = await utils.findByRole('textbox', {
        name: graduateStudies,
      });
      userEvent.clear(input);
      userEvent.type(input, '-5');
      userEvent.tab();

      expect(
        await utils.findByText('Graduate Studies must be positive'),
      ).toBeInTheDocument();
      expect(
        utils.queryByText('Seminary must be positive'),
      ).not.toBeInTheDocument();
    });

    it('names Settling-in in a below-zero error (9)', async () => {
      const utils = renderPage(makeRequest(), { isInternational: true });
      await openForm(utils);

      const input = await utils.findByRole('textbox', { name: settlingIn });
      userEvent.clear(input);
      userEvent.type(input, '-5');
      userEvent.tab();

      expect(
        await utils.findByText('Settling-in/Moving must be positive'),
      ).toBeInTheDocument();
      expect(
        utils.queryByText('Moving Expense must be positive'),
      ).not.toBeInTheDocument();
    });

    it('shows the international maximums in the help text (10)', async () => {
      const utils = renderPage(makeRequest(), { isInternational: true });
      await openForm(utils);

      expect(
        await utils.findByText('$30,000 Maximum, per adoption, not per year'),
      ).toBeInTheDocument();
      expect(
        utils.getByText('$22,000 Maximum per year, per child'),
      ).toBeInTheDocument();
      expect(
        utils.getByText('Maximum amount is $60,000 for primary home'),
      ).toBeInTheDocument();
      expect(utils.getByText('Maximum amount is $26,000')).toBeInTheDocument();
    });
  });

  describe('US staff', () => {
    it("shows today's 14 lines, names and order, with no private school line (5)", async () => {
      const utils = renderPage(makeRequest(), { isInternational: false });
      await openForm(utils);

      await waitFor(() => expectLines(lineNames(utils), usLines));
      expect(
        utils.queryByRole('textbox', { name: privateSchool }),
      ).not.toBeInTheDocument();
      expect(
        utils.getByText('For full-time seminary staff'),
      ).toBeInTheDocument();
    });

    it('shows a saved private school amount, and keeps the line after it is cleared (6)', async () => {
      // The server saves $0, so a build that reads the saved request would hide
      // the line once the response lands
      const utils = renderPage(makeRequest({ nonCollegePrivateSchool: 250 }), {
        isInternational: false,
        savedRequest: { nonCollegePrivateSchool: 0 },
      });
      await openForm(utils);

      const input = await utils.findByRole('textbox', { name: privateSchool });
      await waitFor(() => expect(input).toHaveValue('$250'));

      userEvent.clear(input);
      userEvent.type(input, '0');
      userEvent.tab();

      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation(
          'UpdateAdditionalSalaryRequest',
          {
            id: 'asr-1',
            attributes: { nonCollegePrivateSchool: 0 },
          },
        ),
      );
      // Let the save's response reach the cache before checking
      await act(() => new Promise((resolve) => setTimeout(resolve, 200)));
      expect(
        utils.getByRole('textbox', { name: privateSchool }),
      ).toBeInTheDocument();
    });

    it('counts a saved private school amount in the total (8)', async () => {
      const utils = renderPage(makeRequest({ nonCollegePrivateSchool: 250 }), {
        isInternational: false,
      });
      await openForm(utils);

      await waitFor(() => expect(total(utils)).toHaveTextContent('$350'));
    });

    it('shows the US maximums in the help text (10)', async () => {
      const utils = renderPage(makeRequest(), { isInternational: false });
      await openForm(utils);

      expect(
        await utils.findByText('$25,000 Maximum, per adoption, not per year'),
      ).toBeInTheDocument();
      expect(
        utils.getByText('$21,000 Maximum per year, per child'),
      ).toBeInTheDocument();
      expect(
        utils.getByText('Maximum amount is $50,000 for primary home'),
      ).toBeInTheDocument();
      expect(utils.getByText('Maximum amount is $25,000')).toBeInTheDocument();
    });
  });

  describe('read-only view', () => {
    it("shows an international request's lines and saved amounts (11)", async () => {
      const { findByText, getByRole, getByText, queryByText } = render(
        <ThemeProvider theme={theme}>
          <SnackbarProvider>
            <TestRouter router={{ query: { accountListId: 'account-list-1' } }}>
              <GqlMockedProvider
                mocks={mocks(
                  makeRequest(
                    {
                      nonCollegePrivateSchool: 1200,
                      seminary: 700,
                      movingExpense: 450,
                    },
                    AsrStatusEnum.Pending,
                  ),
                  [hcmPerson(true)],
                )}
              >
                <AdditionalSalaryRequestProvider
                  requestId="asr-1"
                  initialPageType={PageEnum.View}
                >
                  <ViewForm />
                </AdditionalSalaryRequestProvider>
              </GqlMockedProvider>
            </TestRouter>
          </SnackbarProvider>
        </ThemeProvider>,
      );

      const rowOf = (label: string) =>
        getByText(label).closest('tr') as HTMLElement;

      expect(await findByText(privateSchool)).toBeInTheDocument();
      await waitFor(() =>
        expect(rowOf(privateSchool)).toHaveTextContent('$1,200'),
      );
      expect(rowOf(graduateStudies)).toHaveTextContent('$700');
      expect(rowOf(settlingIn)).toHaveTextContent('$450');
      expect(queryByText('Seminary')).not.toBeInTheDocument();
      expect(queryByText('Moving Expense')).not.toBeInTheDocument();
      expect(
        queryByText('For full-time seminary staff'),
      ).not.toBeInTheDocument();

      // Same International order as the form: each line's name, top to bottom
      const table = getByRole('columnheader', { name: 'Category' }).closest(
        'table',
      ) as HTMLElement;
      const names = within(table)
        .getAllByRole('row')
        .map((row) => row.querySelector('td p')?.textContent ?? '')
        .filter((name) => name !== '');
      expectLines(names, internationalLines);
      expect(names).toHaveLength(15);
    });
  });

  describe("spouse's request", () => {
    const household = [hcmPerson(false), hcmPerson(true)];

    it("follows the spouse's international status on the spouse's request (12)", async () => {
      const utils = renderPage(makeRequest(), {
        hcm: household,
        isSpouse: true,
      });
      await openForm(utils);

      expect(
        await utils.findByRole('textbox', { name: graduateStudies }),
      ).toBeInTheDocument();
      expect(
        utils.getByRole('textbox', { name: privateSchool }),
      ).toBeInTheDocument();
      expect(
        utils.queryByRole('textbox', { name: 'Seminary' }),
      ).not.toBeInTheDocument();
    });

    it("follows the primary person's US status on their own request (12)", async () => {
      const utils = renderPage(makeRequest(), { hcm: household });
      await openForm(utils);

      expect(
        await utils.findByRole('textbox', { name: 'Seminary' }),
      ).toBeInTheDocument();
      expect(
        utils.queryByRole('textbox', { name: graduateStudies }),
      ).not.toBeInTheDocument();
    });
  });
});
