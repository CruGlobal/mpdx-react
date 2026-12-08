import { ReactElement } from 'react';
import { waitFor } from '@testing-library/dom';
import { renderHook } from '@testing-library/react-hooks';
import { DeepPartial } from 'ts-essentials';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { mockSession } from '__tests__/util/mockSession';
import { GetUserQuery } from 'src/components/User/GetUser.generated';
import { UsStaffGroupEnum, UserTypeEnum } from 'src/graphql/types.generated';
import { NewStaffQuestionnaireStatusQuery } from './NewStaffQuestionnaireStatus.generated';
import { UserOptionQuery } from './UserPreference.generated';
import { useHrToolsNavItems } from './useHrToolsNavItems';

// A user in a group that is ineligible for every HR Tool and with no staff account
const ineligibleUser = {
  userType: UserTypeEnum.UsStaff,
  usStaffGroup: UsStaffGroupEnum.PartTimeFieldStaff,
  spouseUsStaffGroup: UsStaffGroupEnum.PartTimeFieldStaff,
  staffAccountId: null,
  canViewNewStaffCohorts: false,
};

// A Senior Staff user with a staff account, eligible for the MPD Goal tools
const mpdGoalEligibleUser = {
  userType: UserTypeEnum.UsStaff,
  usStaffGroup: UsStaffGroupEnum.SeniorStaff,
  spouseUsStaffGroup: UsStaffGroupEnum.SeniorStaff,
  staffAccountId: 'staff-account-1',
  canViewNewStaffCohorts: true,
};

// A New Staff user, the only group offered the NSO MPD Questionnaire
const newStaffUser = {
  userType: UserTypeEnum.UsStaff,
  usStaffGroup: UsStaffGroupEnum.NewStaff,
  spouseUsStaffGroup: UsStaffGroupEnum.NewStaff,
  staffAccountId: 'staff-account-1',
  canViewNewStaffCohorts: false,
};

type Mocks = {
  GetUser: GetUserQuery;
  UserOption: UserOptionQuery;
  NewStaffQuestionnaireStatus: NewStaffQuestionnaireStatusQuery;
};

const verifiedUserOption = {
  userOption: { key: 'user_type_verified', value: 'true' },
};

const makeWrapper = (mocks: DeepPartial<Mocks>) => {
  const MocksWrapper = ({ children }: { children: ReactElement }) => (
    <TestRouter>
      <GqlMockedProvider<Mocks> mocks={mocks}>{children}</GqlMockedProvider>
    </TestRouter>
  );
  return MocksWrapper;
};

const Wrapper = makeWrapper({ GetUser: { user: ineligibleUser } });

const MpdGoalEligibleWrapper = makeWrapper({
  GetUser: { user: mpdGoalEligibleUser },
  UserOption: verifiedUserOption,
});

// A user who supervises staff, eligible for the MPD Supervisor Report
const SupervisorEligibleWrapper = makeWrapper({
  GetUser: { user: { ...mpdGoalEligibleUser, supervisesStaff: true } },
  UserOption: verifiedUserOption,
});

describe('useHrToolsNavItems', () => {
  afterEach(() => {
    // mockSession uses mockReturnValue, which clearMocks does not reset
    mockSession({});
    process.env.DEVELOPMENT_ENV = 'false';
    process.env.DISABLE_MPD_GOAL_ADMIN = 'false';
    process.env.DISABLE_NEW_REPORTS = 'false';
  });

  it('hides all items for an ineligible user when not in a development env', async () => {
    const { result, waitForNextUpdate } = renderHook(
      () => useHrToolsNavItems(),
      { wrapper: Wrapper },
    );
    await waitForNextUpdate();

    expect(result.current.items).toEqual([]);
  });

  it('hides every eligible item when DISABLE_NEW_REPORTS is on', async () => {
    process.env.DISABLE_NEW_REPORTS = 'true';
    mockSession({ developer: false });

    const { result, waitForNextUpdate } = renderHook(
      () => useHrToolsNavItems(),
      { wrapper: MpdGoalEligibleWrapper },
    );
    await waitForNextUpdate();

    expect(result.current.items).toEqual([]);
  });

  it('shows all items for an ineligible developer in a development env', async () => {
    process.env.DEVELOPMENT_ENV = 'true';
    mockSession({ developer: true });

    const { result, waitForNextUpdate } = renderHook(
      () => useHrToolsNavItems(),
      { wrapper: Wrapper },
    );
    await waitForNextUpdate();

    expect(result.current.items.map((item) => item.id)).toEqual([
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

  it('hides the mpdGoalAdmin item when DISABLE_MPD_GOAL_ADMIN is on', async () => {
    process.env.DISABLE_MPD_GOAL_ADMIN = 'true';
    mockSession({ developer: false });

    const { result, waitForNextUpdate } = renderHook(
      () => useHrToolsNavItems(),
      { wrapper: MpdGoalEligibleWrapper },
    );
    await waitForNextUpdate();

    const ids = result.current.items.map((item) => item.id);
    // The flag hides mpdGoalAdmin even though the user is otherwise eligible
    expect(ids).not.toContain('mpdGoalAdmin');
    // The sibling goalCalculator item (same eligibility, no flag) stays visible
    expect(ids).toContain('goalCalculator');
  });

  it('shows the mpdGoalAdmin item for an eligible user when DISABLE_MPD_GOAL_ADMIN is off', async () => {
    process.env.DISABLE_MPD_GOAL_ADMIN = 'false';
    mockSession({ developer: false });

    const { result, waitForNextUpdate } = renderHook(
      () => useHrToolsNavItems(),
      { wrapper: MpdGoalEligibleWrapper },
    );
    await waitForNextUpdate();

    expect(result.current.items.map((item) => item.id)).toContain(
      'mpdGoalAdmin',
    );
  });

  it('hides all items for an ineligible non-developer in a development env', async () => {
    process.env.DEVELOPMENT_ENV = 'true';
    mockSession({ developer: false });

    const { result, waitForNextUpdate } = renderHook(
      () => useHrToolsNavItems(),
      { wrapper: Wrapper },
    );
    await waitForNextUpdate();

    expect(result.current.items).toEqual([]);
  });

  it('hides all items for an ineligible developer outside a development env', async () => {
    process.env.DEVELOPMENT_ENV = 'false';
    mockSession({ developer: true });

    const { result, waitForNextUpdate } = renderHook(
      () => useHrToolsNavItems(),
      { wrapper: Wrapper },
    );
    await waitForNextUpdate();

    expect(result.current.items).toEqual([]);
  });

  describe('MPD Supervisor Report while impersonating', () => {
    const renderItemIds = async (
      wrapper: ({ children }: { children: ReactElement }) => ReactElement,
    ) => {
      const { result, waitForNextUpdate } = renderHook(
        () => useHrToolsNavItems(),
        { wrapper },
      );
      await waitForNextUpdate();
      return result.current.items.map((item) => item.id);
    };

    it('hides the MPD Supervisor Report from a non-developer impersonator', async () => {
      mockSession({ impersonating: true, isImpersonatorDeveloper: false });

      const ids = await renderItemIds(SupervisorEligibleWrapper);

      expect(ids).not.toContain('mpdSupervisorReport');
      // Only the supervisor report is removed
      expect(ids).toContain('goalCalculator');
    });

    it('shows the MPD Supervisor Report to a developer impersonator', async () => {
      mockSession({ impersonating: true, isImpersonatorDeveloper: true });

      expect(await renderItemIds(SupervisorEligibleWrapper)).toContain(
        'mpdSupervisorReport',
      );
    });

    it('shows the MPD Supervisor Report when not impersonating', async () => {
      mockSession({ impersonating: false });

      expect(await renderItemIds(SupervisorEligibleWrapper)).toContain(
        'mpdSupervisorReport',
      );
    });

    it('keeps the report hidden from a non-developer impersonator even with the developer bypass', async () => {
      process.env.DEVELOPMENT_ENV = 'true';
      mockSession({
        developer: true,
        impersonating: true,
        isImpersonatorDeveloper: false,
      });

      const ids = await renderItemIds(Wrapper);

      // The bypass still shows the other ineligible items
      expect(ids).toContain('salaryCalculator');
      expect(ids).not.toContain('mpdSupervisorReport');
    });

    it('treats a missing isImpersonatorDeveloper as non-developer', async () => {
      mockSession({ impersonating: true, isImpersonatorDeveloper: undefined });

      expect(await renderItemIds(SupervisorEligibleWrapper)).not.toContain(
        'mpdSupervisorReport',
      );
    });
  });

  describe('supervisors outside US and Hybrid staff', () => {
    // HR data that would qualify a US staff member for many other tools
    const qualifyingUser = { ...mpdGoalEligibleUser, supervisesStaff: true };

    const renderItemIds = async (user: DeepPartial<GetUserQuery['user']>) => {
      const { result, waitForNextUpdate } = renderHook(
        () => useHrToolsNavItems(),
        {
          wrapper: makeWrapper({
            GetUser: { user },
            UserOption: verifiedUserOption,
          }),
        },
      );
      await waitForNextUpdate();
      return result.current.items.map((item) => item.id);
    };

    beforeEach(() => {
      mockSession({ developer: false });
    });

    it.each([
      ['Non-Cru', UserTypeEnum.NonCru],
      ['Cru Global Staff', UserTypeEnum.GlobalStaff],
    ])(
      'shows a %s supervisor only the MPD Supervisor Report',
      async (_label, userType) => {
        expect(await renderItemIds({ ...qualifyingUser, userType })).toEqual([
          'mpdSupervisorReport',
        ]);
      },
    );

    it('shows a Non-Cru person who supervises no staff nothing', async () => {
      expect(
        await renderItemIds({
          ...qualifyingUser,
          userType: UserTypeEnum.NonCru,
          supervisesStaff: false,
        }),
      ).toEqual([]);
    });

    it('keeps every tool for a Hybrid staff supervisor', async () => {
      const ids = await renderItemIds({
        ...qualifyingUser,
        userType: UserTypeEnum.HybridStaff,
      });

      expect(ids).toContain('salaryCalculator');
      expect(ids).toContain('mpdSupervisorReport');
    });

    it('keeps every tool for a Non-Cru developer in a development env', async () => {
      process.env.DEVELOPMENT_ENV = 'true';
      mockSession({ developer: true });

      const ids = await renderItemIds({
        ...ineligibleUser,
        userType: UserTypeEnum.NonCru,
        supervisesStaff: false,
      });

      expect(ids).toContain('salaryCalculator');
      expect(ids).toContain('mpdSupervisorReport');
    });
  });

  describe('mpdGoalAdmin', () => {
    const renderWithUser = (user: typeof mpdGoalEligibleUser) =>
      renderHook(() => useHrToolsNavItems(), {
        wrapper: makeWrapper({
          GetUser: { user },
          UserOption: verifiedUserOption,
        }),
      });

    beforeEach(() => {
      mockSession({ developer: false });
    });

    it('is hidden from a Senior Staff user without goals-team or coordinator access', async () => {
      const { result, waitForNextUpdate } = renderWithUser({
        ...mpdGoalEligibleUser,
        canViewNewStaffCohorts: false,
      });
      await waitForNextUpdate();

      const ids = result.current.items.map((item) => item.id);
      expect(ids).not.toContain('mpdGoalAdmin');
      // The tools that really are group-gated are untouched
      expect(ids).toContain('goalCalculator');
    });

    it('is shown to a coordinator whose own group is ineligible for the MPD Goal tools', async () => {
      const { result, waitForNextUpdate } = renderWithUser({
        ...newStaffUser,
        canViewNewStaffCohorts: true,
      });
      await waitForNextUpdate();

      const ids = result.current.items.map((item) => item.id);
      expect(ids).toContain('mpdGoalAdmin');
      expect(ids).not.toContain('goalCalculator');
    });
  });

  describe('staffSavingFund', () => {
    const renderItemIds = async (user: DeepPartial<GetUserQuery['user']>) => {
      const { result, waitForNextUpdate } = renderHook(
        () => useHrToolsNavItems(),
        {
          wrapper: makeWrapper({
            GetUser: { user },
            UserOption: verifiedUserOption,
          }),
        },
      );
      await waitForNextUpdate();
      return result.current.items.map((item) => item.id);
    };

    beforeEach(() => {
      mockSession({ developer: false });
    });

    it('is shown to a user with a staff account', async () => {
      expect(await renderItemIds(mpdGoalEligibleUser)).toContain(
        'staffSavingFund',
      );
    });

    it('is hidden from paid with designation staff with a staff account', async () => {
      expect(
        await renderItemIds({
          ...mpdGoalEligibleUser,
          usStaffGroup: UsStaffGroupEnum.PaidWithDesignation,
        }),
      ).not.toContain('staffSavingFund');
    });
  });

  describe('partnerReminders', () => {
    const renderItemIds = async (user: DeepPartial<GetUserQuery['user']>) => {
      const { result, waitForNextUpdate } = renderHook(
        () => useHrToolsNavItems(),
        {
          wrapper: makeWrapper({
            GetUser: { user },
            UserOption: verifiedUserOption,
          }),
        },
      );
      await waitForNextUpdate();
      return result.current.items.map((item) => item.id);
    };

    beforeEach(() => {
      mockSession({ developer: false });
    });

    it('is shown to a user with a staff account even when their group is ineligible for every other tool', async () => {
      expect(
        await renderItemIds({
          ...ineligibleUser,
          staffAccountId: 'staff-account-1',
        }),
      ).toContain('partnerReminders');
    });

    it('is hidden from a user without a staff account', async () => {
      expect(await renderItemIds(ineligibleUser)).not.toContain(
        'partnerReminders',
      );
    });
  });

  describe('nsoMpdQuestionnaire', () => {
    const renderWithQuestionnaire = (
      newStaffQuestionnaire: NewStaffQuestionnaireStatusQuery['newStaffQuestionnaire'],
    ) =>
      renderHook(() => useHrToolsNavItems(), {
        wrapper: makeWrapper({
          GetUser: { user: newStaffUser },
          UserOption: verifiedUserOption,
          NewStaffQuestionnaireStatus: { newStaffQuestionnaire },
        }),
      });

    beforeEach(() => {
      mockSession({ developer: false });
    });

    it('is shown to new staff who still have one to fill in', async () => {
      const { result, waitForNextUpdate } = renderWithQuestionnaire({
        id: 'questionnaire-1',
        completed: false,
      });
      await waitForNextUpdate();

      expect(result.current.items.map((item) => item.id)).toContain(
        'nsoMpdQuestionnaire',
      );
    });

    it('is hidden once new staff have completed it', async () => {
      const { result, waitForNextUpdate } = renderWithQuestionnaire({
        id: 'questionnaire-1',
        completed: true,
      });
      await waitForNextUpdate();

      const ids = result.current.items.map((item) => item.id);
      expect(ids).not.toContain('nsoMpdQuestionnaire');
      // The sibling New Staff tool, gated only by group, stays visible
      expect(ids).toContain('nsGoalCalculator');
    });

    it('is hidden when new staff have no questionnaire at all', async () => {
      const { result, waitForNextUpdate } = renderWithQuestionnaire(null);
      await waitForNextUpdate();

      expect(result.current.items.map((item) => item.id)).not.toContain(
        'nsoMpdQuestionnaire',
      );
    });

    it('stays visible for new staff when the status query fails', async () => {
      const { result } = renderHook(() => useHrToolsNavItems(), {
        wrapper: makeWrapper({
          GetUser: { user: newStaffUser },
          UserOption: verifiedUserOption,
          NewStaffQuestionnaireStatus: {
            newStaffQuestionnaire: () => {
              throw new Error('Not authorized');
            },
          },
        } as unknown as DeepPartial<Mocks>),
      });

      await waitFor(() =>
        expect(result.current.items.map((item) => item.id)).toContain(
          'nsoMpdQuestionnaire',
        ),
      );
    });
  });
});
