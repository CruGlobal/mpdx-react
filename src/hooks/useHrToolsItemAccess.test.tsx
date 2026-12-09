import { ReactElement } from 'react';
import { renderHook } from '@testing-library/react-hooks';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { mockSession } from '__tests__/util/mockSession';
import {
  GetUserQuery,
  useGetUserQuery,
} from 'src/components/User/GetUser.generated';
import { UserTypeEnum } from 'src/graphql/types.generated';
import { useHrToolsItemAccess } from './useHrToolsItemAccess';

const otherToolIds = [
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
];
const allIds = [...otherToolIds, 'mpdSupervisorReport'];

// Returns which ids the user may see, once the user has loaded
const allowedIds = async (userType: UserTypeEnum) => {
  const Wrapper = ({ children }: { children: ReactElement }) => (
    <TestRouter>
      <GqlMockedProvider<{ GetUser: GetUserQuery }>
        mocks={{ GetUser: { user: { userType } } }}
      >
        {children}
      </GqlMockedProvider>
    </TestRouter>
  );
  const { result, waitFor } = renderHook(
    () => ({ canShowItem: useHrToolsItemAccess(), user: useGetUserQuery() }),
    { wrapper: Wrapper },
  );
  await waitFor(() => expect(result.current.user.data).toBeDefined());
  return allIds.filter((id) => result.current.canShowItem(id));
};

describe('useHrToolsItemAccess', () => {
  beforeEach(() => {
    mockSession({
      developer: false,
      impersonating: false,
      isImpersonatorDeveloper: false,
    });
  });

  afterEach(() => {
    // mockSession uses mockReturnValue, which clearMocks does not reset
    mockSession({});
    process.env.DEVELOPMENT_ENV = 'false';
  });

  it.each([
    ['Non-Cru', UserTypeEnum.NonCru],
    ['Cru Global Staff', UserTypeEnum.GlobalStaff],
  ])('allows a %s user only the MPD Supervisor Report', async (_l, type) => {
    expect(await allowedIds(type)).toEqual(['mpdSupervisorReport']);
  });

  it.each([
    ['US staff', UserTypeEnum.UsStaff],
    ['Hybrid staff', UserTypeEnum.HybridStaff],
  ])('allows a %s user every item', async (_l, type) => {
    expect(await allowedIds(type)).toEqual(allIds);
  });

  it('allows a Non-Cru developer every item in a development env', async () => {
    process.env.DEVELOPMENT_ENV = 'true';
    mockSession({ developer: true, impersonating: false });

    expect(await allowedIds(UserTypeEnum.NonCru)).toEqual(allIds);
  });

  it('keeps a Non-Cru developer to the report outside a development env', async () => {
    mockSession({ developer: true, impersonating: false });

    expect(await allowedIds(UserTypeEnum.NonCru)).toEqual([
      'mpdSupervisorReport',
    ]);
  });

  it('blocks only the report for a non-developer impersonator', async () => {
    mockSession({ impersonating: true, isImpersonatorDeveloper: false });

    expect(await allowedIds(UserTypeEnum.UsStaff)).toEqual(otherToolIds);
  });

  it('blocks the report for a non-developer impersonator of a Non-Cru user', async () => {
    mockSession({ impersonating: true, isImpersonatorDeveloper: false });

    expect(await allowedIds(UserTypeEnum.NonCru)).toEqual([]);
  });

  it('allows the report for a developer impersonator', async () => {
    mockSession({ impersonating: true, isImpersonatorDeveloper: true });

    expect(await allowedIds(UserTypeEnum.NonCru)).toEqual([
      'mpdSupervisorReport',
    ]);
  });

  it('treats a missing isImpersonatorDeveloper as non-developer', async () => {
    mockSession({ impersonating: true, isImpersonatorDeveloper: undefined });

    expect(await allowedIds(UserTypeEnum.UsStaff)).not.toContain(
      'mpdSupervisorReport',
    );
  });
});
