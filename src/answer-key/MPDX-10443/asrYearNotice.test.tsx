import { ThemeProvider } from '@mui/material/styles';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Settings } from 'luxon';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import {
  afterTestResizeObserver,
  beforeTestResizeObserver,
} from '__tests__/util/windowResizeObserver';
import AdditionalSalaryRequestPage from 'pages/accountLists/[accountListId]/hrTools/additionalSalaryRequest/index.page';
import {
  AsrStatusEnum,
  UsStaffGroupEnum,
  UserTypeEnum,
} from 'src/graphql/types.generated';
import theme from 'src/theme';

const notice = 'Requests submitted after December 28 count toward 2027.';

const renderForm = (asrYear: number) =>
  render(
    <ThemeProvider theme={theme}>
      <SnackbarProvider>
        <TestRouter router={{ query: { accountListId: 'account-list-1' } }}>
          <GqlMockedProvider
            mocks={{
              GetUser: {
                user: {
                  userType: UserTypeEnum.UsStaff,
                  usStaffGroup: UsStaffGroupEnum.SeniorStaff,
                  staffAccountId: 'account-list-1',
                },
              },
              Hcm: { hcm: [{ asrEit: { asrEligibility: true } }] },
              AdditionalSalaryRequest: {
                latestAdditionalSalaryRequest: {
                  id: 'asr-1',
                  status: AsrStatusEnum.InProgress,
                  asrYear,
                  currentYearBackpayAllowed: false,
                  currentYearSalaryNotReceived: 0,
                },
              },
            }}
          >
            <AdditionalSalaryRequestPage />
          </GqlMockedProvider>
        </TestRouter>
      </SnackbarProvider>
    </ThemeProvider>,
  );

describe('MPDX-10443 ASR year notice', () => {
  const originalNow = Settings.now;

  beforeEach(() => {
    beforeTestResizeObserver();
    // 12/30/2026, after the year-end cutoff
    const afterCutoff = new Date('2026-12-30T12:00:00').valueOf();
    Settings.now = () => afterCutoff;
    jest.useFakeTimers({ advanceTimers: true });
    jest.setSystemTime(afterCutoff);
  });

  afterEach(() => {
    afterTestResizeObserver();
    Settings.now = originalNow;
    jest.useRealTimers();
  });

  it('tells the person which year the request counts toward', async () => {
    const { findByRole, findByText } = renderForm(2027);

    userEvent.click(await findByRole('button', { name: /continue/i }));

    expect(await findByText(notice)).toBeInTheDocument();
  });

  it('shows no notice when the request is for the calendar year', async () => {
    const { findByRole, queryByText } = renderForm(2026);

    userEvent.click(await findByRole('button', { name: /continue/i }));
    expect(
      await findByRole('heading', {
        name: /complete the form|edit your request/i,
      }),
    ).toBeInTheDocument();

    expect(
      queryByText(/requests submitted after december 28/i),
    ).not.toBeInTheDocument();
  });
});
