import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { mockSession } from '__tests__/util/mockSession';
import { HcmQuery } from 'src/components/HrTools/Shared/HcmData/Hcm.generated';
import { GetUserQuery } from 'src/components/User/GetUser.generated';
import { UsStaffGroupEnum, UserTypeEnum } from 'src/graphql/types.generated';
import { NewStaffQuestionnaireStatusQuery } from './NewStaffQuestionnaireStatus.generated';
import { UserOptionQuery } from './UserPreference.generated';
import { useHrToolsNavItems } from './useHrToolsNavItems';
import { useNsSalaryCalculatorAccess } from './useNsSalaryCalculatorAccess';

const mutationSpy = jest.fn();

/**
 * What HCM answers for the API's new staff switch: the field's value, an error with this code, or
 * no answer yet
 */
type HcmAnswer = boolean | { errorCode: string } | 'pending';

interface WrapperOptions {
  usStaffGroup?: UsStaffGroupEnum;
  /** Whether the user has confirmed their staff group in MPDX */
  groupConfirmed?: boolean;
  hcm?: HcmAnswer;
}

const hcmMock = (hcm: HcmAnswer) => {
  if (hcm === 'pending') {
    return () => new Promise(() => {});
  }
  if (typeof hcm === 'object') {
    return () => {
      throw new GraphQLError('HCM failed', {
        extensions: { code: hcm.errorCode },
      });
    };
  }
  return [{ newStaffSalaryRequestEligible: hcm }];
};

const makeWrapper = ({
  usStaffGroup = UsStaffGroupEnum.NewStaff,
  groupConfirmed = true,
  hcm = true,
}: WrapperOptions = {}) => {
  const Wrapper: React.FC<{ children: React.ReactElement }> = ({
    children,
  }) => (
    <TestRouter>
      <GqlMockedProvider<{
        GetUser: GetUserQuery;
        UserOption: UserOptionQuery;
        NewStaffQuestionnaireStatus: NewStaffQuestionnaireStatusQuery;
        Hcm: HcmQuery;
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
          Hcm: { hcm: hcmMock(hcm) as never },
        }}
        onCall={mutationSpy}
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

  describe("the API's new staff switch", () => {
    const hcmCalls = () =>
      mutationSpy.mock.calls.filter(
        ([{ operation }]) => operation.operationName === 'Hcm',
      );

    it('denies new staff while HCM says the switch is off', async () => {
      const { result } = renderAccess({ hcm: false });

      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation('Hcm', {}),
      );
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.canUseNsSalaryCalculator).toBe(false);
    });

    it.each(['HCM_UNAVAILABLE', 'HCM_PERSON_NOT_FOUND', 'INTERNAL_ERROR'])(
      'denies new staff without waiting when HCM fails with %s',
      async (errorCode) => {
        const { result } = renderAccess({ hcm: { errorCode } });

        await waitFor(() =>
          expect(mutationSpy).toHaveGraphqlOperation('Hcm', {}),
        );
        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(result.current.canUseNsSalaryCalculator).toBe(false);
      },
    );

    it("asks the global error link not to toast HCM's handled errors", async () => {
      renderAccess();

      await waitFor(() => expect(hcmCalls()).toHaveLength(1));
      const context = hcmCalls()[0][0].operation.getContext();
      expect(context.suppressErrorCodes).toEqual([
        'HCM_UNAVAILABLE',
        'HCM_PERSON_NOT_FOUND',
      ]);
      // Every other error still toasts and reaches monitoring
      expect(context.suppressErrors).toBeUndefined();
    });

    it.each([
      UsStaffGroupEnum.SeniorStaff,
      UsStaffGroupEnum.Intern,
      UsStaffGroupEnum.PaidWithDesignation,
    ])('never asks HCM for %s', async (usStaffGroup) => {
      const { result } = renderAccess({ usStaffGroup });

      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation('GetUser'),
      );
      await waitFor(() => expect(result.current.loading).toBe(false));
      // Let any query the loaded user would start go out
      await act(async () => {});

      expect(hcmCalls()).toHaveLength(0);
    });

    it('stays loading and denied until HCM answers', async () => {
      const { result } = renderAccess({ hcm: 'pending' });

      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation('GetUser'),
      );
      await act(async () => {});

      expect(result.current).toEqual({
        canUseNsSalaryCalculator: false,
        loading: true,
      });
    });
  });
});

describe('New Staff Salary Calculation Form nav item', () => {
  beforeEach(() => {
    mockSession({ developer: false });
  });

  afterEach(() => {
    mockSession({});
    process.env.DISABLE_NEW_REPORTS = 'false';
    process.env.DEVELOPMENT_ENV = 'false';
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

  it.each<[string, HcmAnswer]>([
    ['the API switch is off', false],
    ['HCM is unavailable', { errorCode: 'HCM_UNAVAILABLE' }],
  ])('is hidden from new staff when %s', async (_label, hcm) => {
    const { result } = renderNavItems({ hcm });

    // The New Staff Goal Calculator shows once everything has loaded
    await waitFor(() =>
      expect(result.current.items.map((item) => item.id)).toContain(
        'nsGoalCalculator',
      ),
    );
    await waitFor(() => expect(mutationSpy).toHaveGraphqlOperation('Hcm', {}));
    await act(async () => {});
    expect(result.current.items.map((item) => item.id)).not.toContain(
      'nsSalaryCalculator',
    );
  });

  it('is shown to a developer in a development env while the API switch is off', async () => {
    process.env.DEVELOPMENT_ENV = 'true';
    mockSession({ developer: true });
    const { result } = renderNavItems({ hcm: false });

    await waitFor(() =>
      expect(result.current.items.map((item) => item.id)).toContain(
        'nsSalaryCalculator',
      ),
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
