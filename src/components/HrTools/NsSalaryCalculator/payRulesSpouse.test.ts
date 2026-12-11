import { SalaryRequestPayOption } from 'src/graphql/types.generated';
import {
  averyCalculations,
  jordanCalculations,
} from './NsSalaryCalculatorTestWrapper';
import {
  hasZeroSalary,
  isInfoComplete,
  isPayComplete,
  needsEffectiveDate,
} from './payRules';

const { Full, Partial, Delayed } = SalaryRequestPayOption;

type PayRequest = NonNullable<Parameters<typeof isPayComplete>[0]>;

/** Household B: Avery and Jordan both join staff, each with their own answers */
const couple = (overrides: Partial<PayRequest> = {}): PayRequest => ({
  previouslyHired: false,
  payOption: Full,
  spousePreviouslyHired: false,
  spousePayOption: Full,
  effectiveDate: '2027-01-01',
  newStaffCalculations: averyCalculations,
  spouseNewStaffCalculations: jordanCalculations,
  ...overrides,
});

/** Household A with leftover spouse answers, which only count for a joining spouse */
const single = (overrides: Partial<PayRequest> = {}): PayRequest =>
  couple({ spouseNewStaffCalculations: null, ...overrides });

describe('payRules for a joining spouse', () => {
  describe('isInfoComplete', () => {
    it("needs the joining spouse's own hired-before answer", () => {
      expect(isInfoComplete(couple({ spousePreviouslyHired: null }))).toBe(
        false,
      );
      expect(isInfoComplete(couple({ spousePreviouslyHired: true }))).toBe(
        true,
      );
      expect(isInfoComplete(couple({ previouslyHired: null }))).toBe(false);
    });

    it('ignores spouse answers when the spouse is not joining', () => {
      expect(isInfoComplete(single({ spousePreviouslyHired: null }))).toBe(
        true,
      );
    });
  });

  describe('needsEffectiveDate', () => {
    it('is true unless every joining person chose Delayed Payroll', () => {
      expect(needsEffectiveDate(couple({ payOption: Delayed }))).toBe(true);
      expect(needsEffectiveDate(couple({ spousePayOption: Delayed }))).toBe(
        true,
      );
      expect(
        needsEffectiveDate(
          couple({ payOption: Delayed, spousePayOption: Delayed }),
        ),
      ).toBe(false);
    });

    it('is true while the spouse has not chosen yet', () => {
      expect(
        needsEffectiveDate(
          couple({ payOption: Delayed, spousePayOption: null }),
        ),
      ).toBe(true);
    });

    it('ignores a spouse choice when the spouse is not joining', () => {
      expect(
        needsEffectiveDate(
          single({ payOption: Delayed, spousePayOption: Full }),
        ),
      ).toBe(false);
      expect(
        needsEffectiveDate(
          single({ payOption: Full, spousePayOption: Delayed }),
        ),
      ).toBe(true);
    });
  });

  describe('isPayComplete', () => {
    it('needs a pay choice from each joining person', () => {
      expect(isPayComplete(couple())).toBe(true);
      expect(isPayComplete(couple({ spousePayOption: null }))).toBe(false);
      expect(isPayComplete(couple({ payOption: null }))).toBe(false);
    });

    it('lets each person choose differently', () => {
      expect(
        isPayComplete(couple({ payOption: Delayed, spousePayOption: Full })),
      ).toBe(true);
    });

    it('refuses Delayed Payroll only for the person Cru hired before', () => {
      expect(
        isPayComplete(
          couple({ spousePreviouslyHired: true, spousePayOption: Delayed }),
        ),
      ).toBe(false);
      expect(
        isPayComplete(
          couple({
            spousePreviouslyHired: true,
            payOption: Delayed,
            spousePayOption: Full,
          }),
        ),
      ).toBe(true);
    });

    it('needs a pay start date unless both chose Delayed Payroll', () => {
      expect(
        isPayComplete(
          couple({
            payOption: Delayed,
            spousePayOption: Full,
            effectiveDate: null,
          }),
        ),
      ).toBe(false);
      expect(
        isPayComplete(
          couple({
            payOption: Delayed,
            spousePayOption: Delayed,
            effectiveDate: null,
          }),
        ),
      ).toBe(true);
    });

    it('needs a partial salary only from a person who chose Partial Pay', () => {
      const averyPartial = {
        ...averyCalculations,
        tempSalary: 20000,
      };
      expect(
        isPayComplete(
          couple({
            payOption: Partial,
            newStaffCalculations: averyPartial,
            spousePayOption: Full,
          }),
        ),
      ).toBe(true);
      expect(isPayComplete(couple({ spousePayOption: Partial }))).toBe(false);
      expect(
        isPayComplete(
          couple({
            spousePayOption: Partial,
            spouseNewStaffCalculations: {
              ...jordanCalculations,
              tempSalary: 30000.01,
            },
          }),
        ),
      ).toBe(false);
    });
  });

  describe('a $0 line 11', () => {
    const jordanZero = { ...jordanCalculations, salary: 0 };

    it('is allowed when that person chose Delayed Payroll', () => {
      const request = couple({
        spousePayOption: Delayed,
        spouseNewStaffCalculations: jordanZero,
      });
      expect(hasZeroSalary(request)).toBe(false);
      expect(isPayComplete(request)).toBe(true);
    });

    it('blocks the request when that person is paid', () => {
      const request = couple({
        payOption: Delayed,
        spousePayOption: Full,
        spouseNewStaffCalculations: jordanZero,
      });
      expect(hasZeroSalary(request)).toBe(true);
      expect(isPayComplete(request)).toBe(false);
    });
  });
});
