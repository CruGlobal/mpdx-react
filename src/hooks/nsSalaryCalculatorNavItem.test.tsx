import { act, renderHook, waitFor } from '@testing-library/react';
import { mockSession } from '__tests__/util/mockSession';
import { UsStaffGroupEnum } from 'src/graphql/types.generated';
import {
  HcmAnswer,
  WrapperOptions,
  makeWrapper,
  mutationSpy,
} from './nsSalaryCalculatorAccessTestUtils';
import { useHrToolsNavItems } from './useHrToolsNavItems';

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
