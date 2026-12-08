import { ReactElement } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { render } from '@testing-library/react';
import { renderHook } from '@testing-library/react-hooks';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { mockSession } from '__tests__/util/mockSession';
import {
  MultiPageMenu,
  NavTypeEnum,
} from 'src/components/Shared/MultiPageLayout/MultiPageMenu/MultiPageMenu';
import {
  GetUserQuery,
  useGetUserQuery,
} from 'src/components/User/GetUser.generated';
import { UsStaffGroupEnum, UserTypeEnum } from 'src/graphql/types.generated';
import {
  UserOptionQuery,
  useUserOptionQuery,
} from 'src/hooks/UserPreference.generated';
import { useNavPages } from 'src/hooks/useNavPages';
import theme from 'src/theme';

const accountListId = 'account-list-1';

// The user fields the HR Tools rules read
type User = {
  userType: UserTypeEnum;
  supervisesStaff: boolean;
  usStaffGroup: UsStaffGroupEnum | null;
  spouseUsStaffGroup: UsStaffGroupEnum | null;
  staffAccountId: string | null;
  canViewNewStaffCohorts: boolean;
};
type Mocks = { GetUser: GetUserQuery; UserOption: UserOptionQuery };

// Every field the HR Tools rules read, so no generated mock value decides a test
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

// HR data that would qualify a US staff member for many other tools
const qualifyingHrData = {
  usStaffGroup: UsStaffGroupEnum.SeniorStaff,
  spouseUsStaffGroup: UsStaffGroupEnum.SeniorStaff,
  staffAccountId: '1000012345',
  canViewNewStaffCohorts: true,
};

const usStaffSupervisor = {
  ...baseUser,
  userType: UserTypeEnum.UsStaff,
  usStaffGroup: UsStaffGroupEnum.SeniorStaff,
  staffAccountId: '1000012345',
  supervisesStaff: true,
};

// What a confirmed Senior Staff member with a staff account sees today
// Every HR tool title other than the MPD Supervisor Report
const otherToolTitles = [
  'Salary Calculation Form',
  'Savings Fund Transfer',
  'New Staff Goal Calculator',
  'NSO MPD Questionnaire',
  'MPD Goal Calculator',
  'MPD Goal Calculator Admin Table',
  'MHA Calculation Tool',
  'Additional Salary Request',
  'Paid with Designation Support Goal Calculator',
  'Ministry Partner Reminders',
];

const seniorStaffTools = [
  'salaryCalculator',
  'staffSavingFund',
  'goalCalculator',
  'mhaCalculator',
  'additionalSalaryRequest',
  'partnerReminders',
];

const makeWrapper = (user: User, userTypeVerified = 'true') => {
  const Wrapper = ({ children }: { children: ReactElement }) => (
    <TestRouter router={{ query: { accountListId }, isReady: true }}>
      <GqlMockedProvider<Mocks>
        mocks={{
          GetUser: { user },
          UserOption: {
            userOption: { key: 'user_type_verified', value: userTypeVerified },
          },
        }}
      >
        {children}
      </GqlMockedProvider>
    </TestRouter>
  );
  Wrapper.displayName = 'HrToolsMenuWrapper';
  return Wrapper;
};

// The HR Tools menu items, or null when the HR Tools menu is not shown
const hrToolsMenu = async (user: User, userTypeVerified = 'true') => {
  const { result, waitFor } = renderHook(
    () => ({
      nav: useNavPages(false),
      user: useGetUserQuery().data,
      option: useUserOptionQuery({ variables: { key: 'user_type_verified' } })
        .data,
    }),
    { wrapper: makeWrapper(user, userTypeVerified) },
  );
  // Read the menu only once the user and their user group option have loaded
  await waitFor(() => {
    expect(result.current.user).toBeDefined();
    expect(result.current.option).toBeDefined();
  });
  const page = result.current.nav.navPages.find(
    (page) => page.id === 'hr-tools-page',
  );
  return page ? (page.items ?? []).map((item) => item.id) : null;
};

describe('MPDX-10456 HR Tools menu for supervisors of any user group', () => {
  beforeEach(() => {
    mockSession({
      developer: false,
      impersonating: false,
      isImpersonatorDeveloper: false,
    });
  });

  afterEach(() => {
    process.env.DEVELOPMENT_ENV = 'false';
  });

  it('AC1: a confirmed Non-Cru supervisor sees HR Tools with only the MPD Supervisor Report', async () => {
    expect(await hrToolsMenu(nonCruSupervisor)).toEqual([
      'mpdSupervisorReport',
    ]);
  });

  it('AC2: a confirmed Cru Global Staff supervisor sees HR Tools with only the MPD Supervisor Report', async () => {
    expect(await hrToolsMenu(globalSupervisor)).toEqual([
      'mpdSupervisorReport',
    ]);
  });

  it.each([
    ['Non-Cru', nonCruSupervisor],
    ['Cru Global Staff', globalSupervisor],
  ])(
    'AC4: the side menu on HR Tools pages lists only the MPD Supervisor Report for a %s supervisor',
    async (_label, supervisor) => {
      const { findByText, queryByText } = render(
        <ThemeProvider theme={theme}>
          <TestRouter router={{ query: { accountListId }, isReady: true }}>
            <GqlMockedProvider<Mocks>
              mocks={{
                GetUser: { user: { ...supervisor, ...qualifyingHrData } },
                UserOption: {
                  userOption: { key: 'user_type_verified', value: 'true' },
                },
              }}
            >
              <MultiPageMenu
                isOpen
                selectedId="mpdSupervisorReport"
                onClose={() => {}}
                navType={NavTypeEnum.HrTools}
              />
            </GqlMockedProvider>
          </TestRouter>
        </ThemeProvider>,
      );

      expect(await findByText('MPD Supervisor Report')).toBeInTheDocument();
      otherToolTitles.forEach((title) =>
        expect(queryByText(title)).not.toBeInTheDocument(),
      );
    },
  );

  it.each([
    ['Non-Cru', nonCruSupervisor],
    ['Cru Global Staff', globalSupervisor],
  ])(
    'AC5: a %s supervisor whose HR data qualifies for other tools still sees only the report',
    async (_label, user) => {
      expect(await hrToolsMenu({ ...user, ...qualifyingHrData })).toEqual([
        'mpdSupervisorReport',
      ]);
    },
  );

  it.each([
    ['Non-Cru', UserTypeEnum.NonCru],
    ['Cru Global Staff', UserTypeEnum.GlobalStaff],
  ])(
    'AC6: a %s person who does not supervise staff sees no HR Tools menu',
    async (_label, userType) => {
      expect(
        await hrToolsMenu({ ...baseUser, userType, supervisesStaff: false }),
      ).toBeNull();
    },
  );

  it('AC7: a US staff supervisor sees the same tools as today', async () => {
    expect(await hrToolsMenu(usStaffSupervisor)).toEqual([
      ...seniorStaffTools,
      'mpdSupervisorReport',
    ]);
  });

  it('AC7: a US staff member who does not supervise sees the same tools as today', async () => {
    expect(
      await hrToolsMenu({ ...usStaffSupervisor, supervisesStaff: false }),
    ).toEqual(seniorStaffTools);
  });

  it('AC7: a Hybrid staff supervisor sees the same tools as today', async () => {
    expect(
      await hrToolsMenu({
        ...usStaffSupervisor,
        userType: UserTypeEnum.HybridStaff,
      }),
    ).toEqual([...seniorStaffTools, 'mpdSupervisorReport']);
  });

  it('AC8: a Non-Cru supervisor who has not confirmed their user group sees no HR Tools menu', async () => {
    expect(await hrToolsMenu(nonCruSupervisor, 'false')).toBeNull();
  });

  it('AC10: a non-developer impersonating a Non-Cru supervisor does not see the report in the menu', async () => {
    mockSession({
      developer: false,
      impersonating: true,
      isImpersonatorDeveloper: false,
    });

    const items = await hrToolsMenu(nonCruSupervisor);

    expect(items ?? []).not.toContain('mpdSupervisorReport');
  });

  it('Decided: a Non-Cru developer in a development env still sees every HR tool', async () => {
    process.env.DEVELOPMENT_ENV = 'true';
    mockSession({
      developer: true,
      impersonating: false,
      isImpersonatorDeveloper: false,
    });

    expect(
      await hrToolsMenu({
        ...baseUser,
        userType: UserTypeEnum.NonCru,
        supervisesStaff: false,
      }),
    ).toEqual([
      'salaryCalculator',
      'staffSavingFund',
      'nsGoalCalculator',
      'nsoMpdQuestionnaire',
      'goalCalculator',
      'mpdGoalAdmin',
      'mhaCalculator',
      'additionalSalaryRequest',
      'pdsGoalCalculator',
      'partnerReminders',
      'mpdSupervisorReport',
    ]);
  });
});
