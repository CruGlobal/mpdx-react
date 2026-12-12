import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { Settings } from 'luxon';
import { SalaryRequestStatusEnum } from 'src/graphql/types.generated';
import {
  formatEffectiveDates,
  useEffectiveDateOptions,
} from '../EffectiveDateStep/useEffectiveDateOptions';
import { useSalaryCalculator } from '../SalaryCalculatorContext/SalaryCalculatorContext';
import {
  SalaryCalculatorTestWrapper,
  SalaryCalculatorTestWrapperProps,
} from '../SalaryCalculatorTestWrapper';
import { useEffectivePaycheckDate } from './useEffectivePaycheckDate';

const wrapperWith = (
  props: Partial<SalaryCalculatorTestWrapperProps> = {},
): React.FC<{ children: React.ReactNode }> => {
  const Wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <SalaryCalculatorTestWrapper {...props}>
      {children}
    </SalaryCalculatorTestWrapper>
  );
  return Wrapper;
};

const mutationSpy = jest.fn();

describe('useEffectivePaycheckDate', () => {
  it('returns the formatted regularProcessDate when the effective date matches a payroll date', async () => {
    const { result } = renderHook(() => useEffectivePaycheckDate(), {
      wrapper: wrapperWith({
        salaryRequestMock: {
          status: SalaryRequestStatusEnum.InProgress,
          effectiveDate: '2026-06-01',
        },
        payrollDates: [
          { startDate: '2026-06-01', regularProcessDate: '2026-06-10' },
          { startDate: '2026-12-01', regularProcessDate: '2026-12-10' },
        ],
      }),
    });

    await waitFor(() => expect(result.current).toBe('6/10/2026'));
  });

  it('uses the effective date it is given over the calculation one', async () => {
    const { result } = renderHook(
      () => useEffectivePaycheckDate('2026-12-01'),
      {
        wrapper: wrapperWith({
          salaryRequestMock: {
            status: SalaryRequestStatusEnum.InProgress,
            effectiveDate: '2026-06-01',
          },
          payrollDates: [
            { startDate: '2026-06-01', regularProcessDate: '2026-06-10' },
            { startDate: '2026-12-01', regularProcessDate: '2026-12-10' },
          ],
        }),
      },
    );

    await waitFor(() => expect(result.current).toBe('12/10/2026'));
  });

  it('returns null when the effective date is not in the payroll dates list', async () => {
    const { result } = renderHook(() => useEffectivePaycheckDate(), {
      wrapper: wrapperWith({
        salaryRequestMock: {
          status: SalaryRequestStatusEnum.InProgress,
          effectiveDate: '2026-06-01',
        },
        payrollDates: [
          { startDate: '2026-12-01', regularProcessDate: '2026-12-10' },
        ],
        onCall: mutationSpy,
      }),
    });

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('PayrollDates'),
    );
    expect(result.current).toBeNull();
  });

  it('returns null when payrollDates is empty', async () => {
    const { result } = renderHook(() => useEffectivePaycheckDate(), {
      wrapper: wrapperWith({
        salaryRequestMock: {
          status: SalaryRequestStatusEnum.InProgress,
          effectiveDate: '2026-06-01',
        },
        payrollDates: [],
        onCall: mutationSpy,
      }),
    });

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('PayrollDates'),
    );
    expect(result.current).toBeNull();
  });

  it('returns null when the calculation has no effective date', async () => {
    const { result } = renderHook(() => useEffectivePaycheckDate(), {
      wrapper: wrapperWith({
        salaryRequestMock: {
          status: SalaryRequestStatusEnum.InProgress,
          effectiveDate: null,
        },
        payrollDates: [
          { startDate: '2026-06-01', regularProcessDate: '2026-06-10' },
        ],
        onCall: mutationSpy,
      }),
    });

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('PayrollDates'),
    );
    expect(result.current).toBeNull();
  });

  // MPDX-10487: approval drops the request's own period from the pick list
  describe('when the pick list no longer has the request’s own period', () => {
    const approvedProps: Partial<SalaryCalculatorTestWrapperProps> = {
      salaryRequestMock: {
        status: SalaryRequestStatusEnum.Approved,
        effectiveDate: '2026-12-01',
        effectivePaycheckDate: '2026-12-15',
      },
      payrollDates: [
        { startDate: '2026-12-16', regularProcessDate: '2026-12-31' },
      ],
    };

    // Returns the hook's value with whether its inputs have loaded
    const renderPaycheckDate = (
      props: Partial<SalaryCalculatorTestWrapperProps>,
      effectiveDate?: string,
    ) =>
      renderHook(
        () => ({
          paycheckDate: useEffectivePaycheckDate(effectiveDate),
          calculationLoaded: !!useSalaryCalculator().calculation,
          pickListLoaded: !!useEffectiveDateOptions(),
        }),
        { wrapper: wrapperWith({ ...props, onCall: mutationSpy }) },
      );

    it('falls back to the request’s own paycheck date', async () => {
      const { result } = renderPaycheckDate(approvedProps);

      await waitFor(() =>
        expect(result.current.paycheckDate).toBe('12/15/2026'),
      );
    });

    it('falls back when it is given the request’s own effective date', async () => {
      const { result } = renderPaycheckDate(approvedProps, '2026-12-01');

      await waitFor(() =>
        expect(result.current.paycheckDate).toBe('12/15/2026'),
      );
    });

    it('does not fall back for a date that is not the request’s own', async () => {
      const { result } = renderPaycheckDate(approvedProps, '2026-11-16');

      await waitFor(() =>
        expect(result.current).toMatchObject({
          calculationLoaded: true,
          pickListLoaded: true,
        }),
      );
      expect(result.current.paycheckDate).toBeNull();
    });

    it('does not fall back when the request has no effective date', async () => {
      const { result } = renderPaycheckDate({
        ...approvedProps,
        salaryRequestMock: {
          ...approvedProps.salaryRequestMock,
          effectiveDate: null,
        },
      });

      await waitFor(() =>
        expect(result.current).toMatchObject({
          calculationLoaded: true,
          pickListLoaded: true,
        }),
      );
      expect(result.current.paycheckDate).toBeNull();
    });

    it('prefers the pick list date while the period can still be picked', async () => {
      const { result } = renderPaycheckDate({
        salaryRequestMock: {
          status: SalaryRequestStatusEnum.InProgress,
          effectiveDate: '2026-12-01',
          effectivePaycheckDate: '2026-12-20',
        },
        payrollDates: [
          { startDate: '2026-12-01', regularProcessDate: '2026-12-15' },
        ],
      });

      await waitFor(() =>
        expect(result.current.paycheckDate).toBe('12/15/2026'),
      );
    });

    it('returns null until the pick list loads', async () => {
      const { result } = renderPaycheckDate({
        ...approvedProps,
        // The pick list never loads
        payrollDates: (() => {
          throw new Error('Payroll dates are unavailable');
        }) as never,
      });

      await waitFor(() => expect(result.current.calculationLoaded).toBe(true));
      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation('PayrollDates'),
      );
      expect(result.current).toMatchObject({
        pickListLoaded: false,
        paycheckDate: null,
      });
    });

    describe('outside UTC', () => {
      const defaultZone = Settings.defaultZone;

      beforeEach(() => {
        // Jest pins the process zone to UTC, so only a zone east of UTC makes
        // a date read as UTC midnight format differently from a local one
        Settings.defaultZone = 'Asia/Tokyo';
      });

      afterEach(() => {
        Settings.defaultZone = defaultZone;
      });

      it('reads the paycheck date the same way the pick list does', async () => {
        const [pickListOption] = formatEffectiveDates(
          [{ startDate: '2026-12-01', regularProcessDate: '2026-12-15' }],
          'en-US',
        );
        const { result } = renderPaycheckDate(approvedProps);

        await waitFor(() =>
          expect(result.current.paycheckDate).toBe(pickListOption.shortLabel),
        );
      });
    });
  });
});
