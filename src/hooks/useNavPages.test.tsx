import { ReactElement } from 'react';
import { act, renderHook } from '@testing-library/react-hooks';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { mockSession } from '__tests__/util/mockSession';
import { HcmQuery } from 'src/components/HrTools/Shared/HcmData/Hcm.generated';
import { GetUserQuery } from 'src/components/User/GetUser.generated';
import { UsStaffGroupEnum, UserTypeEnum } from 'src/graphql/types.generated';
import { NewStaffQuestionnaireStatusQuery } from './NewStaffQuestionnaireStatus.generated';
import { UserOptionQuery } from './UserPreference.generated';
import { useNavPages } from './useNavPages';

const accountListId = 'account-list-1';
const mutationSpy = jest.fn();

// Wrapper for asserting HR Tools visibility by user type for a New Staff household.
// The household is in no open training unless a questionnaire is passed.
const makeWrapper = (
  userType: UserTypeEnum,
  userTypeVerified = 'true',
  newStaffQuestionnaire: NewStaffQuestionnaireStatusQuery['newStaffQuestionnaire'] = null,
) => {
  const wrapper = ({ children }: { children: ReactElement }) => (
    <TestRouter router={{ query: { accountListId }, isReady: true }}>
      <GqlMockedProvider<{
        GetUser: GetUserQuery;
        UserOption: UserOptionQuery;
        NewStaffQuestionnaireStatus: NewStaffQuestionnaireStatusQuery;
        Hcm: HcmQuery;
      }>
        mocks={{
          GetUser: {
            user: {
              userType,
              usStaffGroup: UsStaffGroupEnum.NewStaff,
              spouseUsStaffGroup: UsStaffGroupEnum.NewStaff,
            },
          },
          UserOption: {
            userOption: { key: 'user_type_verified', value: userTypeVerified },
          },
          NewStaffQuestionnaireStatus: { newStaffQuestionnaire },
          // The API's switch for the New Staff Salary Calculation Form is on
          Hcm: { hcm: [{ newStaffSalaryRequestEligible: true }] },
        }}
        onCall={mutationSpy}
      >
        {children}
      </GqlMockedProvider>
    </TestRouter>
  );
  wrapper.displayName = 'NavPagesWrapper';
  return wrapper;
};

const nonUsStaffUser = {
  userType: UserTypeEnum.GlobalStaff,
  usStaffGroup: null,
  spouseUsStaffGroup: null,
  staffAccountId: null,
  supervisesStaff: false,
};

const Wrapper = ({ children }: { children: ReactElement }) => (
  <TestRouter>
    <GqlMockedProvider<{ GetUser: GetUserQuery; UserOption: UserOptionQuery }>
      mocks={{
        GetUser: { user: nonUsStaffUser },
        UserOption: {
          userOption: { key: 'user_type_verified', value: 'true' },
        },
      }}
    >
      {children}
    </GqlMockedProvider>
  </TestRouter>
);

const ReportsDisabledWrapper = ({ children }: { children: ReactElement }) => (
  <TestRouter>
    <GqlMockedProvider<{ GetUser: GetUserQuery; UserOption: UserOptionQuery }>
      mocks={{
        GetUser: { user: nonUsStaffUser },
        UserOption: {
          userOption: { key: 'user_type_verified', value: 'false' },
        },
      }}
    >
      {children}
    </GqlMockedProvider>
  </TestRouter>
);

describe('useNavPages', () => {
  afterEach(() => {
    process.env.DEVELOPMENT_ENV = 'false';
    process.env.DISABLE_NEW_REPORTS = 'false';
  });

  it('shows the HR Tools tab for a us staff user', async () => {
    const { result, waitFor } = renderHook(() => useNavPages(false), {
      wrapper: makeWrapper(UserTypeEnum.UsStaff),
    });

    await waitFor(() =>
      expect(result.current.navPages.map((page) => page.id)).toContain(
        'hr-tools-page',
      ),
    );
  });

  it('shows the HR Tools tab for a hybrid staff user', async () => {
    const { result, waitFor } = renderHook(() => useNavPages(false), {
      wrapper: makeWrapper(UserTypeEnum.HybridStaff),
    });

    await waitFor(() =>
      expect(result.current.navPages.map((page) => page.id)).toContain(
        'hr-tools-page',
      ),
    );
  });

  it.each([
    ['Non-Cru', UserTypeEnum.NonCru],
    ['Cru Global Staff', UserTypeEnum.GlobalStaff],
  ])(
    'shows the HR Tools tab with only the supervisor report to a %s supervisor',
    async (_label, userType) => {
      mockSession({ developer: false });
      const SupervisorWrapper = ({ children }: { children: ReactElement }) => (
        <TestRouter router={{ query: { accountListId }, isReady: true }}>
          <GqlMockedProvider<{
            GetUser: GetUserQuery;
            UserOption: UserOptionQuery;
          }>
            mocks={{
              GetUser: {
                user: { ...nonUsStaffUser, userType, supervisesStaff: true },
              },
              UserOption: {
                userOption: { key: 'user_type_verified', value: 'true' },
              },
            }}
          >
            {children}
          </GqlMockedProvider>
        </TestRouter>
      );

      const { result, waitFor } = renderHook(() => useNavPages(false), {
        wrapper: SupervisorWrapper,
      });

      await waitFor(() =>
        expect(
          result.current.navPages
            .find((page) => page.id === 'hr-tools-page')
            ?.items?.map((item) => item.id),
        ).toEqual(['mpdSupervisorReport']),
      );
    },
  );

  it('hides the HR Tools tab for a non-US Staff user when not in a development env', async () => {
    mockSession({ developer: false });

    const { result, waitForNextUpdate } = renderHook(() => useNavPages(false), {
      wrapper: Wrapper,
    });
    await waitForNextUpdate();

    expect(result.current.navPages.map((page) => page.id)).not.toContain(
      'hr-tools-page',
    );
  });

  it('hides the HR Tools tab for a non-US Staff non-developer in a development env', async () => {
    process.env.DEVELOPMENT_ENV = 'true';
    mockSession({ developer: false });

    const { result, waitForNextUpdate } = renderHook(() => useNavPages(false), {
      wrapper: Wrapper,
    });
    await waitForNextUpdate();

    expect(result.current.navPages.map((page) => page.id)).not.toContain(
      'hr-tools-page',
    );
  });

  it('shows the HR Tools tab for a non-US Staff developer in a development env', async () => {
    process.env.DEVELOPMENT_ENV = 'true';
    mockSession({ developer: true });

    const { result, waitForNextUpdate } = renderHook(() => useNavPages(false), {
      wrapper: Wrapper,
    });
    await waitForNextUpdate();

    expect(result.current.navPages.map((page) => page.id)).toContain(
      'hr-tools-page',
    );
  });

  it('shows the HR Tools tab for a developer when reports are disabled', async () => {
    process.env.DEVELOPMENT_ENV = 'true';
    mockSession({ developer: true });

    const { result, waitFor } = renderHook(() => useNavPages(false), {
      wrapper: ReportsDisabledWrapper,
    });

    await waitFor(() =>
      expect(result.current.navPages.map((page) => page.id)).toContain(
        'hr-tools-page',
      ),
    );
  });

  it('hides the HR Tools tab when reports are disabled and there is no questionnaire', async () => {
    process.env.DISABLE_NEW_REPORTS = 'true';
    mockSession({ developer: false });

    const { result, waitFor } = renderHook(() => useNavPages(false), {
      wrapper: makeWrapper(UserTypeEnum.UsStaff, 'false'),
    });
    // The flag skips the questionnaire query, so wait for the user to load instead
    await waitFor(() => {
      expect(mutationSpy).toHaveGraphqlOperation('GetUser');
    });
    await act(async () => {});

    expect(result.current.navPages.map((page) => page.id)).not.toContain(
      'hr-tools-page',
    );
  });

  // New staff often reach NSO before confirming their user group, so the questionnaire and the
  // New Staff Salary Calculation Form skip that check
  it('shows the HR Tools tab with only the salary form before the user group is confirmed', async () => {
    mockSession({ developer: false });

    const { result, waitFor } = renderHook(() => useNavPages(false), {
      wrapper: makeWrapper(UserTypeEnum.UsStaff, 'false'),
    });

    await waitFor(() =>
      expect(
        result.current.navPages
          .find((page) => page.id === 'hr-tools-page')
          ?.items?.map((item) => item.id),
      ).toEqual(['nsSalaryCalculator']),
    );
  });

  it('shows the HR Tools tab with only the new staff tools before the user group is confirmed', async () => {
    mockSession({ developer: false });

    const { result, waitFor } = renderHook(() => useNavPages(false), {
      wrapper: makeWrapper(UserTypeEnum.UsStaff, 'false', {
        id: 'questionnaire-1',
        completed: false,
      }),
    });

    await waitFor(() =>
      expect(
        result.current.navPages
          .find((page) => page.id === 'hr-tools-page')
          ?.items?.map((item) => item.id),
      ).toEqual(['nsSalaryCalculator', 'nsoMpdQuestionnaire']),
    );
  });
});
