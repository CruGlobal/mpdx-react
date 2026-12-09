import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { mockSession } from '__tests__/util/mockSession';
import { GetUserQuery } from 'src/components/User/GetUser.generated';
import { UsStaffGroupEnum, UserTypeEnum } from 'src/graphql/types.generated';
import { NewStaffQuestionnaireStatusQuery } from './NewStaffQuestionnaireStatus.generated';
import { UserOptionQuery } from './UserPreference.generated';
import { useHrToolsNavItems } from './useHrToolsNavItems';
import { useNsSalaryCalculatorAccess } from './useNsSalaryCalculatorAccess';

interface WrapperOptions {
  usStaffGroup?: UsStaffGroupEnum;
  /** Whether the user has confirmed their staff group in MPDX */
  groupConfirmed?: boolean;
}

const makeWrapper = ({
  usStaffGroup = UsStaffGroupEnum.NewStaff,
  groupConfirmed = true,
}: WrapperOptions = {}) => {
  const Wrapper: React.FC<{ children: React.ReactElement }> = ({
    children,
  }) => (
    <TestRouter>
      <GqlMockedProvider<{
        GetUser: GetUserQuery;
        UserOption: UserOptionQuery;
        NewStaffQuestionnaireStatus: NewStaffQuestionnaireStatusQuery;
      }>
        mocks={{
          GetUser: {
            user: {
              userType: UserTypeEnum.UsStaff,
              usStaffGroup,
              spouseUsStaffGroup: null,
              staffAccountId: 'staff-account-1',
              supervisesStaff: false,
              canViewNewStaffCohorts: false,
            },
          },
          UserOption: {
            userOption: {
              key: 'user_type_verified',
              value: groupConfirmed ? 'true' : 'false',
            },
          },
          NewStaffQuestionnaireStatus: { newStaffQuestionnaire: null },
        }}
      >
        {children}
      </GqlMockedProvider>
    </TestRouter>
  );
  return Wrapper;
};

const renderAccess = (options?: WrapperOptions) =>
  renderHook(() => useNsSalaryCalculatorAccess(), {
    wrapper: makeWrapper(options),
  });

describe('useNsSalaryCalculatorAccess', () => {
  afterEach(() => {
    process.env.DISABLE_NEW_REPORTS = 'false';
  });

  it('is denied until the user has loaded', () => {
    const { result } = renderAccess();

    expect(result.current).toEqual({
      canUseNsSalaryCalculator: false,
      loading: true,
    });
  });

  it.each([
    UsStaffGroupEnum.NewStaff,
    UsStaffGroupEnum.NewInternationalStaff,
    UsStaffGroupEnum.NewStaffStint,
  ])('allows %s', async (usStaffGroup) => {
    const { result } = renderAccess({ usStaffGroup });

    await waitFor(() =>
      expect(result.current.canUseNsSalaryCalculator).toBe(true),
    );
  });

  it('allows new staff who have not confirmed their staff group', async () => {
    const { result } = renderAccess({ groupConfirmed: false });

    await waitFor(() =>
      expect(result.current.canUseNsSalaryCalculator).toBe(true),
    );
  });

  it.each([
    UsStaffGroupEnum.SeniorStaff,
    UsStaffGroupEnum.Intern,
    UsStaffGroupEnum.PaidWithDesignation,
  ])('denies %s', async (usStaffGroup) => {
    const { result } = renderAccess({ usStaffGroup });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.canUseNsSalaryCalculator).toBe(false);
  });

  it('denies everyone while DISABLE_NEW_REPORTS is on', async () => {
    process.env.DISABLE_NEW_REPORTS = 'true';
    const { result } = renderAccess();

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.canUseNsSalaryCalculator).toBe(false);
  });
});

describe('New Staff Salary Calculation Form nav item', () => {
  beforeEach(() => {
    mockSession({ developer: false });
  });

  afterEach(() => {
    mockSession({});
    process.env.DISABLE_NEW_REPORTS = 'false';
  });

  const renderNavItems = (options?: WrapperOptions) =>
    renderHook(() => useHrToolsNavItems(), { wrapper: makeWrapper(options) });

  it('shows after the New Staff Goal Calculator for new staff', async () => {
    const { result } = renderNavItems();

    await waitFor(() =>
      expect(result.current.items.map((item) => item.id)).toEqual(
        expect.arrayContaining(['nsGoalCalculator', 'nsSalaryCalculator']),
      ),
    );
    const ids = result.current.items.map((item) => item.id);
    expect(ids.indexOf('nsSalaryCalculator')).toBe(
      ids.indexOf('nsGoalCalculator') + 1,
    );
    expect(
      result.current.items.find((item) => item.id === 'nsSalaryCalculator')
        ?.title,
    ).toBe('New Staff Salary Calculation Form');
  });

  it('shows for new staff who have not confirmed their staff group', async () => {
    const { result } = renderNavItems({ groupConfirmed: false });

    await waitFor(() =>
      expect(result.current.items.map((item) => item.id)).toEqual([
        'nsSalaryCalculator',
      ]),
    );
  });

  it('is hidden while DISABLE_NEW_REPORTS is on', async () => {
    process.env.DISABLE_NEW_REPORTS = 'true';
    const { result } = renderNavItems();

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.items.map((item) => item.id)).not.toContain(
      'nsSalaryCalculator',
    );
  });

  it('is hidden from senior staff', async () => {
    const { result } = renderNavItems({
      usStaffGroup: UsStaffGroupEnum.SeniorStaff,
    });

    await waitFor(() =>
      expect(result.current.items.map((item) => item.id)).toContain(
        'salaryCalculator',
      ),
    );
    expect(result.current.items.map((item) => item.id)).not.toContain(
      'nsSalaryCalculator',
    );
  });
});
