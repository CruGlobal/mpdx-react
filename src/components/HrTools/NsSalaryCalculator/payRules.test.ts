import { SalaryRequestPayOption } from 'src/graphql/types.generated';
import { NsCalculationFieldsFragment } from './NsSalaryCalculation.generated';
import {
  PARTIAL_MINIMUM,
  allowedPayOptions,
  formatMax,
  hasZeroSalary,
  isInfoComplete,
  isPayComplete,
  needsEffectiveDate,
  partialMaximum,
} from './payRules';

const { Full, Partial, Delayed } = SalaryRequestPayOption;

// Line 11 has cents, so the maximum is checked to the cent
const calculations = (
  overrides: Partial<NsCalculationFieldsFragment> = {},
): NsCalculationFieldsFragment => ({
  annualBase: 29500,
  additionalSalary: 11800,
  multiplierIncrement: 0.4,
  baseSubtotal: 41300,
  geographicAdjustment: 11564,
  geographicMultiplier: 0.28,
  tenureAdjustment: 0,
  capSubtotal: 52864,
  secaFraction: 0.22,
  capSeca: 11630.08,
  capWithSeca: 64494.08,
  capPercentage403b: 0.07,
  maximumAllowableSalary: 69348.47,
  salary: 42776.37,
  seca: 9410.8,
  salaryWithSeca: 52187.17,
  percentage403b: 0.07,
  grossSalary: 56115.24,
  salaryCap: 56115.24,
  tempSalary: null,
  tempSeca: null,
  tempWithSeca: null,
  tempGross: null,
  requestedGross: 56115.24,
  ...overrides,
});

type PayRequest = NonNullable<Parameters<typeof isPayComplete>[0]>;

const request = (overrides: Partial<PayRequest> = {}): PayRequest => ({
  previouslyHired: false,
  payOption: Full,
  spousePreviouslyHired: null,
  spousePayOption: null,
  effectiveDate: '2027-01-01',
  newStaffCalculations: calculations(),
  spouseNewStaffCalculations: null,
  ...overrides,
});

const partialRequest = (
  tempSalary: number | null,
  spouseTempSalary?: number | null,
): PayRequest =>
  request({
    payOption: Partial,
    newStaffCalculations: calculations({ tempSalary }),
    ...(spouseTempSalary !== undefined && {
      spousePreviouslyHired: false,
      spousePayOption: Partial,
    }),
    spouseNewStaffCalculations:
      spouseTempSalary === undefined
        ? null
        : calculations({ salary: 30000, tempSalary: spouseTempSalary }),
  });

// Household D: Avery's line 11 is $0, or Jordan's when spouseSalary is given
const zeroRequest = (
  payOption: SalaryRequestPayOption | null,
  { salary = 0, spouseSalary }: { salary?: number; spouseSalary?: number } = {},
): PayRequest =>
  request({
    payOption,
    effectiveDate: payOption === Delayed ? null : '2027-01-01',
    newStaffCalculations: calculations({ salary }),
    // A joining spouse makes the same choice here
    ...(spouseSalary !== undefined && {
      spousePreviouslyHired: false,
      spousePayOption: payOption,
    }),
    spouseNewStaffCalculations:
      spouseSalary === undefined
        ? null
        : calculations({ salary: spouseSalary }),
  });

describe('payRules', () => {
  describe('allowedPayOptions', () => {
    it.each([false, null, undefined])(
      'offers Delayed Payroll when previously hired is %s',
      (previouslyHired) => {
        expect(allowedPayOptions(previouslyHired)).toEqual([
          Full,
          Partial,
          Delayed,
        ]);
      },
    );

    it('leaves out Delayed Payroll for someone Cru hired before', () => {
      expect(allowedPayOptions(true)).toEqual([Full, Partial]);
    });
  });

  it('sets the partial minimum to $1,200', () => {
    expect(PARTIAL_MINIMUM).toBe(1200);
  });

  it('caps the partial salary at line 11 to the cent', () => {
    expect(partialMaximum({ salary: 42776.37 })).toBe(42776.37);
  });

  describe('needsEffectiveDate', () => {
    it.each([Full, Partial, null, undefined])('is true for %s', (payOption) => {
      expect(needsEffectiveDate(request({ payOption }))).toBe(true);
    });

    it('is false for Delayed Payroll', () => {
      expect(needsEffectiveDate(request({ payOption: Delayed }))).toBe(false);
    });

    it('is true with no request', () => {
      expect(needsEffectiveDate(null)).toBe(true);
    });
  });

  describe('isInfoComplete', () => {
    it.each([null, undefined])('is false for %p', (value) => {
      expect(isInfoComplete(value)).toBe(false);
    });

    it.each([
      [null, false],
      [undefined, false],
      [false, true],
      [true, true],
    ])('for previously hired %p is %p', (previouslyHired, expected) => {
      expect(isInfoComplete(request({ previouslyHired }))).toBe(expected);
    });
  });

  describe('isPayComplete', () => {
    it('is false with no request or no pay choice', () => {
      expect(isPayComplete(null)).toBe(false);
      expect(isPayComplete(undefined)).toBe(false);
      expect(isPayComplete(request({ payOption: null }))).toBe(false);
    });

    it('needs a pay start date for Full Pay', () => {
      expect(isPayComplete(request({ effectiveDate: null }))).toBe(false);
      expect(isPayComplete(request())).toBe(true);
    });

    it('allows Delayed Payroll with no date only for someone never hired', () => {
      const delayed = { payOption: Delayed, effectiveDate: null };
      expect(isPayComplete(request(delayed))).toBe(true);
      expect(
        isPayComplete(request({ ...delayed, previouslyHired: true })),
      ).toBe(false);
    });

    it('needs a saved partial salary for Partial Pay', () => {
      expect(isPayComplete(partialRequest(null))).toBe(false);
    });

    it('accepts exactly $1,200 and refuses one cent less', () => {
      expect(isPayComplete(partialRequest(1200))).toBe(true);
      expect(isPayComplete(partialRequest(1199.99))).toBe(false);
    });

    it('accepts exactly line 11 and refuses one cent more', () => {
      expect(isPayComplete(partialRequest(42776.37))).toBe(true);
      expect(isPayComplete(partialRequest(42776.38))).toBe(false);
    });

    it('needs a pay start date for Partial Pay too', () => {
      expect(
        isPayComplete({ ...partialRequest(20000), effectiveDate: null }),
      ).toBe(false);
    });

    it("checks a joining spouse's partial salary against their own line 11", () => {
      expect(isPayComplete(partialRequest(20000, null))).toBe(false);
      expect(isPayComplete(partialRequest(20000, 30000.01))).toBe(false);
      expect(isPayComplete(partialRequest(20000, 30000))).toBe(true);
    });

    it('is false for Partial Pay when nobody has calculations', () => {
      expect(
        isPayComplete(
          request({ payOption: Partial, newStaffCalculations: null }),
        ),
      ).toBe(false);
    });
  });

  describe('hasZeroSalary', () => {
    it.each([Full, Partial])(
      "is true for %s when the user's line 11 is $0",
      (payOption) => {
        expect(hasZeroSalary(zeroRequest(payOption))).toBe(true);
      },
    );

    it.each([Full, Partial])(
      "is true for %s when only the joining spouse's line 11 is $0",
      (payOption) => {
        expect(
          hasZeroSalary(
            zeroRequest(payOption, { salary: 42776.37, spouseSalary: 0 }),
          ),
        ).toBe(true);
      },
    );

    it('is true for a line 11 that rounds to $0.00', () => {
      expect(hasZeroSalary(zeroRequest(Full, { salary: 0.004 }))).toBe(true);
      expect(hasZeroSalary(zeroRequest(Full, { salary: 0.01 }))).toBe(false);
    });

    it('is false for Delayed Payroll with a $0 line 11', () => {
      expect(hasZeroSalary(zeroRequest(Delayed))).toBe(false);
    });

    it('is false before a pay choice is made', () => {
      expect(hasZeroSalary(zeroRequest(null))).toBe(false);
      expect(hasZeroSalary(null)).toBe(false);
      expect(hasZeroSalary(undefined)).toBe(false);
    });

    it('is false when every joining line 11 has pay', () => {
      expect(hasZeroSalary(partialRequest(20000, 30000))).toBe(false);
      expect(hasZeroSalary(request())).toBe(false);
    });
  });

  describe('isPayComplete with a $0 line 11', () => {
    it('blocks Full Pay for the user or a joining spouse', () => {
      expect(isPayComplete(zeroRequest(Full))).toBe(false);
      expect(
        isPayComplete(zeroRequest(Full, { salary: 42776.37, spouseSalary: 0 })),
      ).toBe(false);
    });

    it('blocks Full Pay for a line 11 that rounds to $0.00', () => {
      expect(isPayComplete(zeroRequest(Full, { salary: 0.004 }))).toBe(false);
    });

    it('blocks Partial Pay', () => {
      expect(
        isPayComplete({
          ...zeroRequest(Partial),
          newStaffCalculations: calculations({ salary: 0, tempSalary: 1200 }),
        }),
      ).toBe(false);
    });

    it('allows Delayed Payroll', () => {
      expect(isPayComplete(zeroRequest(Delayed))).toBe(true);
      expect(
        isPayComplete(zeroRequest(Delayed, { salary: 0, spouseSalary: 0 })),
      ).toBe(true);
    });

    it('is false with no pay choice yet', () => {
      expect(isPayComplete(zeroRequest(null))).toBe(false);
    });
  });

  describe('formatMax', () => {
    it('shows whole dollars when the value has no cents', () => {
      expect(formatMax(42776, 'en-US')).toBe('$42,776');
      expect(formatMax(1200, 'en-US')).toBe('$1,200');
    });

    it('shows cents when the value has cents', () => {
      expect(formatMax(42776.37, 'en-US')).toBe('$42,776.37');
      expect(formatMax(42776.5, 'en-US')).toBe('$42,776.50');
    });
  });
});
