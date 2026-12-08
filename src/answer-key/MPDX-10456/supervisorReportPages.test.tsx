import { ThemeProvider } from '@mui/material/styles';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterLuxon } from '@mui/x-date-pickers/AdapterLuxon';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { mockSession } from '__tests__/util/mockSession';
import { render } from '__tests__/util/testingLibraryReactMock';
import {
  afterTestResizeObserver,
  beforeTestResizeObserver,
} from '__tests__/util/windowResizeObserver';
import { MpdSupervisorReportPage } from 'pages/accountLists/[accountListId]/hrTools/mpdSupervisorReport/index.page';
import MPGAReportPage from 'pages/accountLists/[accountListId]/reports/mpgaIncomeExpenses/index.page';
import { StaffExpenseReportPage } from 'pages/accountLists/[accountListId]/reports/staffExpense/index.page';
import { ManagedStaffQuery } from 'src/components/HrTools/MpdSupervisorReport/ManagedStaff.generated';
import { managedStaffMock } from 'src/components/HrTools/MpdSupervisorReport/mpdSupervisorReportMocks';
import {
  RequiredUserGroupEnum,
  UserTypeAccess,
} from 'src/components/Shared/UserTypeAccess/UserTypeAccess';
import { GetUserQuery } from 'src/components/User/GetUser.generated';
import { UsStaffGroupEnum, UserTypeEnum } from 'src/graphql/types.generated';
import theme from 'src/theme';

// The user fields the HR Tools rules read
type User = {
  userType: UserTypeEnum;
  supervisesStaff: boolean;
  usStaffGroup: UsStaffGroupEnum | null;
  spouseUsStaffGroup: UsStaffGroupEnum | null;
  staffAccountId: string | null;
  canViewNewStaffCohorts: boolean;
};

const limitedAccess = 'Access to this feature is limited.';
const viewedStaffAccountId = 'staff-1';

const baseUser = {
  usStaffGroup: null,
  spouseUsStaffGroup: null,
  staffAccountId: null,
  canViewNewStaffCohorts: false,
};

const nonCruSupervisor = {
  ...baseUser,
  userType: UserTypeEnum.NonCru,
  supervisesStaff: true,
};

const globalSupervisor = {
  ...baseUser,
  userType: UserTypeEnum.GlobalStaff,
  supervisesStaff: true,
};

const supervisors: Array<[string, User]> = [
  ['Non-Cru', nonCruSupervisor],
  ['Cru Global Staff', globalSupervisor],
];

// A supervisor with their own staff account and a group that would pass the self-view check
const supervisorsWithOwnAccount: Array<[string, User]> = [
  [
    'Non-Cru',
    {
      ...nonCruSupervisor,
      usStaffGroup: UsStaffGroupEnum.SeniorStaff,
      staffAccountId: '1000012345',
    },
  ],
  [
    'Cru Global Staff',
    {
      ...globalSupervisor,
      usStaffGroup: UsStaffGroupEnum.SeniorStaff,
      staffAccountId: '1000012345',
    },
  ],
];

const Providers: React.FC<{
  user: User;
  staffAccountId?: string;
  children: React.ReactElement;
}> = ({ user, staffAccountId, children }) => (
  <ThemeProvider theme={theme}>
    <SnackbarProvider>
      <LocalizationProvider dateAdapter={AdapterLuxon}>
        <TestRouter
          router={{
            isReady: true,
            query: {
              accountListId: 'account-list-1',
              ...(staffAccountId && { staffAccountId }),
            },
          }}
        >
          <GqlMockedProvider<{
            GetUser: GetUserQuery;
            ManagedStaff: ManagedStaffQuery;
          }>
            mocks={{
              GetUser: { user },
              ManagedStaff: managedStaffMock(),
            }}
          >
            {children}
          </GqlMockedProvider>
        </TestRouter>
      </LocalizationProvider>
    </SnackbarProvider>
  </ThemeProvider>
);

describe('MPDX-10456 Supervisor Report pages for supervisors of any user group', () => {
  beforeEach(() => {
    beforeTestResizeObserver();
    mockSession({
      developer: false,
      impersonating: false,
      isImpersonatorDeveloper: false,
    });
  });

  afterEach(() => {
    afterTestResizeObserver();
    process.env.DEVELOPMENT_ENV = 'false';
  });

  it.each(supervisors)(
    'AC3: a %s supervisor opens the MPD Supervisor Report',
    async (_label, user) => {
      const { findAllByRole, queryByText } = render(
        <Providers user={user}>
          <MpdSupervisorReportPage />
        </Providers>,
      );

      expect(
        (await findAllByRole('heading', { name: /mpd supervisor report/i }))[0],
      ).toBeInTheDocument();
      expect(queryByText(limitedAccess)).not.toBeInTheDocument();
    },
  );

  it.each([
    ['Non-Cru', UserTypeEnum.NonCru],
    ['Cru Global Staff', UserTypeEnum.GlobalStaff],
  ])(
    'AC6: a %s person who does not supervise staff gets limited access on the report page',
    async (_label, userType) => {
      const { findByText } = render(
        <Providers user={{ ...baseUser, userType, supervisesStaff: false }}>
          <MpdSupervisorReportPage />
        </Providers>,
      );

      expect(await findByText(limitedAccess)).toBeInTheDocument();
    },
  );

  describe('AC9: other HR tool pages keep the user group rule for a Non-Cru supervisor', () => {
    it.each([
      ['a tool with a staff group rule', RequiredUserGroupEnum.Asr],
      ['a tool for staff account holders', RequiredUserGroupEnum.StaffAccount],
      ['a tool with no group rule', undefined],
    ])('%s shows limited access', async (_label, requireUserGroups) => {
      const { findByText, queryByText } = render(
        <Providers
          user={{
            ...nonCruSupervisor,
            usStaffGroup: UsStaffGroupEnum.SeniorStaff,
            spouseUsStaffGroup: UsStaffGroupEnum.SeniorStaff,
            staffAccountId: '1000012345',
          }}
        >
          <UserTypeAccess requireUserGroups={requireUserGroups}>
            <div>Tool content</div>
          </UserTypeAccess>
        </Providers>,
      );

      expect(await findByText(limitedAccess)).toBeInTheDocument();
      expect(queryByText('Tool content')).not.toBeInTheDocument();
    });
  });

  describe('AC11: a supervisor opens a staff member report from the Supervisor Report', () => {
    it.each(supervisors)(
      'a %s supervisor sees that staff member’s Income/Expense Analysis',
      async (_label, user) => {
        const { findByText, queryByText } = render(
          <Providers user={user} staffAccountId={viewedStaffAccountId}>
            <MPGAReportPage />
          </Providers>,
        );

        expect(
          await findByText(/ministry partner giving analysis/i),
        ).toBeInTheDocument();
        expect(queryByText(limitedAccess)).not.toBeInTheDocument();
      },
    );

    it.each(supervisors)(
      'a %s supervisor sees that staff member’s Staff Expense Report',
      async (_label, user) => {
        const { findByRole, queryByText } = render(
          <Providers user={user} staffAccountId={viewedStaffAccountId}>
            <StaffExpenseReportPage />
          </Providers>,
        );

        expect(
          await findByRole('heading', { name: 'Staff Expense Report' }),
        ).toBeInTheDocument();
        expect(queryByText(limitedAccess)).not.toBeInTheDocument();
      },
    );
  });

  describe('AC11: a person who does not supervise staff cannot open a staff member report', () => {
    const nonSupervisor = {
      ...baseUser,
      userType: UserTypeEnum.NonCru,
      supervisesStaff: false,
    };

    it('shows limited access on the Income/Expense Analysis', async () => {
      const { findByText } = render(
        <Providers user={nonSupervisor} staffAccountId={viewedStaffAccountId}>
          <MPGAReportPage />
        </Providers>,
      );

      expect(await findByText(limitedAccess)).toBeInTheDocument();
    });

    it('shows limited access on the Staff Expense Report', async () => {
      const { findByText } = render(
        <Providers user={nonSupervisor} staffAccountId={viewedStaffAccountId}>
          <StaffExpenseReportPage />
        </Providers>,
      );

      expect(await findByText(limitedAccess)).toBeInTheDocument();
    });
  });

  describe('AC12: opening those reports for themselves keeps the user group rule', () => {
    it.each(supervisorsWithOwnAccount)(
      'a %s person gets limited access on their own Income/Expense Analysis',
      async (_label, user) => {
        const { findByText } = render(
          <Providers user={user}>
            <MPGAReportPage />
          </Providers>,
        );

        expect(await findByText(limitedAccess)).toBeInTheDocument();
      },
    );

    it.each(supervisorsWithOwnAccount)(
      'a %s person gets limited access on their own Staff Expense Report',
      async (_label, user) => {
        const { findByText } = render(
          <Providers user={user}>
            <StaffExpenseReportPage />
          </Providers>,
        );

        expect(await findByText(limitedAccess)).toBeInTheDocument();
      },
    );
  });
});
