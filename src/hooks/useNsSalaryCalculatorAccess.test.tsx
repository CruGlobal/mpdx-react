import { act, renderHook, waitFor } from '@testing-library/react';
import { UsStaffGroupEnum } from 'src/graphql/types.generated';
import {
  WrapperOptions,
  makeWrapper,
  mutationSpy,
} from './nsSalaryCalculatorAccessTestUtils';
import { useNsSalaryCalculatorAccess } from './useNsSalaryCalculatorAccess';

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
