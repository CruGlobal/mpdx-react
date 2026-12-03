import { ThemeProvider } from '@mui/material/styles';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormikProvider } from 'formik';
import { Settings } from 'luxon';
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

const note =
  "From 12/29 through the end of February, put last year's short pay in Previous Year's Salary Not Received. This field opens again March 1.";
const moveMessage =
  "Move this amount to Previous Year's Salary Not Received. This year's salary not received can't be requested from 12/29 through the end of February.";
const alertLine =
  "Move this year's salary not received to Previous Year's Salary Not Received.";

const currentYearName = /current year's .*salary not received/i;
const currentYearLabel =
  "Current year's (2027) salary not received due to inadequate support";
const previousYearLabel =
  "Previous year's (2026) salary not received due to inadequate support";
const previousYearName = /previous year's .*salary not received/i;

const mutationSpy = jest.fn();

const makeRequest = (
  currentYearBackpayAllowed: boolean,
  currentYearSalaryNotReceived: number,
  status: AsrStatusEnum = AsrStatusEnum.InProgress,
) => ({
  id: 'asr-1',
  status,
  currentYearBackpayAllowed,
  asrYear: 2027,
  phoneNumber: '4075551234',
  emailAddress: 'staff@cru.org',
  currentYearSalaryNotReceived,
  previousYearSalaryNotReceived: 0,
  additionalSalaryWithinMax: 100,
  adoption: 0,
  counselingNonMedical: 0,
  healthcareExpensesExceedingLimit: 0,
  babysittingMinistryEvents: 0,
  childrenMinistryTripExpenses: 0,
  childrenCollegeEducation: 0,
  movingExpense: 0,
  seminary: 0,
  housingDownPayment: 0,
  autoPurchase: 0,
  expensesNotApprovedWithin90Days: 0,
  totalAdditionalSalaryRequested: currentYearSalaryNotReceived + 100,
  additionalInfo: '',
  progressiveApprovalTierReason: null,
  calculations: {
    currentSalaryCap: 100000,
    combinedCap: 200000,
    staffAccountBalance: 100000,
    staffAccountDeficitLimit: 0,
    availableStaffAccountBalance: 100000,
    remainingAllowableSalary: 100000,
    approvalThreshold: 100000,
    unpaidHouseholdAsrAmount: 0,
    unpaidHouseholdAsrs: [],
  },
});

const mocks = (request: ReturnType<typeof makeRequest>) => ({
  GetUser: {
    user: {
      userType: UserTypeEnum.UsStaff,
      usStaffGroup: UsStaffGroupEnum.SeniorStaff,
      staffAccountId: 'account-list-1',
    },
  },
  Hcm: {
    hcm: [{ asrEit: { asrEligibility: true } }],
  },
  AdditionalSalaryRequest: {
    latestAdditionalSalaryRequest: request,
  },
});

const renderPage = (
  request: ReturnType<typeof makeRequest>,
  isSpouse = false,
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
          <GqlMockedProvider mocks={mocks(request)} onCall={mutationSpy}>
            <AdditionalSalaryRequestPage />
          </GqlMockedProvider>
        </TestRouter>
      </SnackbarProvider>
    </ThemeProvider>,
  );

// Opens the Complete the Form step and returns the current-year input
const openForm = async (utils: ReturnType<typeof renderPage>) => {
  userEvent.click(await utils.findByRole('button', { name: /continue/i }));
  return utils.findByRole('textbox', { name: currentYearName });
};

const ViewForm: React.FC = () => {
  const formik = useAdditionalSalaryRequestForm();
  return (
    <FormikProvider value={formik}>
      <CompleteFormCard />
    </FormikProvider>
  );
};

describe('MPDX-10443 current-year backpay window', () => {
  beforeEach(() => {
    beforeTestResizeObserver();
  });

  afterEach(() => {
    afterTestResizeObserver();
  });

  describe('window closed, no leftover amount', () => {
    it('grays out the current-year field and shows the note under it', async () => {
      const utils = renderPage(makeRequest(false, 0));
      const input = await openForm(utils);

      await waitFor(() => expect(input).toBeDisabled());
      expect(utils.getByText(note)).toBeInTheDocument();
      expect(utils.queryByText(moveMessage)).not.toBeInTheDocument();
    });

    it('uses the note as the field description', async () => {
      const utils = renderPage(makeRequest(false, 0));
      const input = await openForm(utils);

      await waitFor(() => expect(input).toHaveAccessibleDescription(note));
    });

    it("keeps Previous Year's field open", async () => {
      const utils = renderPage(makeRequest(false, 0));
      await openForm(utils);

      expect(
        utils.getByRole('textbox', { name: previousYearName }),
      ).toBeEnabled();
    });
  });

  describe('window open', () => {
    it('leaves the current-year field as today', async () => {
      const utils = renderPage(makeRequest(true, 0));
      const input = await openForm(utils);

      expect(input).toBeEnabled();
      expect(utils.queryByText(note)).not.toBeInTheDocument();
      expect(utils.queryByText(moveMessage)).not.toBeInTheDocument();
    });

    it('still lets a current-year amount reach the submit confirmation', async () => {
      const utils = renderPage(makeRequest(true, 500));
      await openForm(utils);

      userEvent.click(await utils.findByRole('button', { name: /submit/i }));

      expect(await utils.findByRole('dialog')).toBeInTheDocument();
      expect(utils.queryByText(alertLine)).not.toBeInTheDocument();
      expect(utils.queryByText(moveMessage)).not.toBeInTheDocument();
    });
  });

  describe('window closed, leftover amount', () => {
    it('keeps the field editable and shows the move message instead of the note', async () => {
      const utils = renderPage(makeRequest(false, 1500));
      const input = await openForm(utils);

      expect(await utils.findByText(moveMessage)).toBeInTheDocument();
      expect(input).toBeEnabled();
      expect(utils.queryByText(note)).not.toBeInTheDocument();
    });

    it('blocks Submit and explains why', async () => {
      const utils = renderPage(makeRequest(false, 1500));
      await openForm(utils);

      userEvent.click(await utils.findByRole('button', { name: /submit/i }));

      expect(
        await utils.findByText(alertLine, { selector: 'li' }),
      ).toBeInTheDocument();
      expect(utils.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('clears the message and saves $0 when the person empties the field', async () => {
      const utils = renderPage(makeRequest(false, 1500));
      const input = await openForm(utils);
      await utils.findByText(moveMessage);

      userEvent.clear(input);
      userEvent.type(input, '0');
      userEvent.tab();

      await waitFor(() =>
        expect(utils.queryByText(moveMessage)).not.toBeInTheDocument(),
      );
      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation(
          'UpdateAdditionalSalaryRequest',
          {
            id: 'asr-1',
            attributes: { currentYearSalaryNotReceived: 0 },
          },
        ),
      );
    });
  });

  describe('window closed, leftover amount, after editing', () => {
    it('lets Submit through once the person types 0', async () => {
      const utils = renderPage(makeRequest(false, 1500));
      const input = await openForm(utils);
      await utils.findByText(moveMessage);

      userEvent.clear(input);
      userEvent.type(input, '0');
      userEvent.tab();
      userEvent.click(await utils.findByRole('button', { name: /submit/i }));

      expect(await utils.findByRole('dialog')).toBeInTheDocument();
      expect(utils.queryByText(alertLine)).not.toBeInTheDocument();
    });

    it('still autosaves a different non-zero amount', async () => {
      const utils = renderPage(makeRequest(false, 1500));
      const input = await openForm(utils);
      await utils.findByText(moveMessage);

      userEvent.clear(input);
      userEvent.type(input, '1000');
      userEvent.tab();

      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation(
          'UpdateAdditionalSalaryRequest',
          {
            id: 'asr-1',
            attributes: { currentYearSalaryNotReceived: 1000 },
          },
        ),
      );
      expect(utils.getByText(moveMessage)).toBeInTheDocument();
    });
  });

  describe("spouse's request", () => {
    it('grays out the current-year field with the note', async () => {
      const utils = renderPage(makeRequest(false, 0), true);
      const input = await openForm(utils);

      await waitFor(() => expect(input).toBeDisabled());
      expect(utils.getByText(note)).toBeInTheDocument();
      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation('AdditionalSalaryRequest', {
          isSpouse: true,
        }),
      );
    });
  });

  describe('read-only view', () => {
    it('shows the saved amount as today, with no note or message', async () => {
      const { findByText, queryByText } = render(
        <ThemeProvider theme={theme}>
          <SnackbarProvider>
            <TestRouter router={{ query: { accountListId: 'account-list-1' } }}>
              <GqlMockedProvider
                mocks={mocks(makeRequest(false, 1500, AsrStatusEnum.Pending))}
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

      expect(await findByText('$1,500')).toBeInTheDocument();
      expect(queryByText(note)).not.toBeInTheDocument();
      expect(queryByText(moveMessage)).not.toBeInTheDocument();
      expect(await findByText(currentYearLabel)).toBeInTheDocument();
      expect(await findByText(previousYearLabel)).toBeInTheDocument();
    });
  });

  describe('label years', () => {
    const originalNow = Settings.now;

    beforeEach(() => {
      // Mid-2026: neither the browser's year nor year-end math gives 2027
      const midYear = new Date('2026-06-15T12:00:00').valueOf();
      Settings.now = () => midYear;
      jest.useFakeTimers({ advanceTimers: true });
      jest.setSystemTime(midYear);
    });

    afterEach(() => {
      Settings.now = originalNow;
      jest.useRealTimers();
    });

    it("names the year fields from the request's asrYear", async () => {
      const utils = renderPage(makeRequest(false, 0));
      await openForm(utils);

      expect(
        await utils.findByRole('textbox', { name: currentYearLabel }),
      ).toBeInTheDocument();
      expect(
        utils.getByRole('textbox', { name: previousYearLabel }),
      ).toBeInTheDocument();
    });
  });
});
