import i18n from 'src/lib/i18n';
import { getFieldConfig } from './AdditionalSalaryRequestContext';
import {
  CompleteFormCategory,
  getInternationalLabels,
  getInternationalShortLabels,
  internationalFieldOrder,
  internationalOnlyFields,
  linesForStaffType,
} from './internationalAsrFields';

const t = i18n.t;

const usCategories: CompleteFormCategory[] = getFieldConfig(t).map(
  ({ key }) => ({
    key,
    label: `${key} label`,
    description: `${key} description`,
  }),
);

const keys = (categories: CompleteFormCategory[]) =>
  categories.map(({ key }) => key);

describe('internationalAsrFields', () => {
  describe('internationalFieldOrder', () => {
    it('lists every field once', () => {
      expect(new Set(internationalFieldOrder).size).toBe(
        internationalFieldOrder.length,
      );
      expect([...internationalFieldOrder].sort()).toEqual(
        keys(usCategories).sort(),
      );
    });

    it('puts private school after college and settling-in after auto purchase', () => {
      const position = (key: string) => internationalFieldOrder.indexOf(key);

      expect(position('nonCollegePrivateSchool')).toBe(
        position('childrenCollegeEducation') + 1,
      );
      expect(position('seminary')).toBe(
        position('nonCollegePrivateSchool') + 1,
      );
      expect(position('movingExpense')).toBe(position('autoPurchase') + 1);
      expect(position('expensesNotApprovedWithin90Days')).toBe(
        position('movingExpense') + 1,
      );
    });
  });

  it('marks only private school as international-only', () => {
    expect(internationalOnlyFields).toEqual(['nonCollegePrivateSchool']);
  });

  it('names the renamed lines', () => {
    expect(getInternationalLabels(t)).toEqual({
      seminary: 'Approved Graduate Studies',
      movingExpense: 'Settling-in expenses/moving',
    });
    expect(getInternationalShortLabels(t)).toEqual({
      seminary: 'Graduate Studies',
      movingExpense: 'Settling-in/Moving',
    });
  });

  describe('linesForStaffType for international staff', () => {
    const lines = () =>
      linesForStaffType(usCategories, t, { isInternational: true });

    it("returns the International form's order", () => {
      expect(keys(lines())).toEqual(internationalFieldOrder);
    });

    it('renames Seminary and Moving Expense and drops their descriptions', () => {
      const line = (key: string) => lines().find((item) => item.key === key);

      expect(line('seminary')).toEqual({
        key: 'seminary',
        label: 'Approved Graduate Studies',
      });
      expect(line('movingExpense')).toEqual({
        key: 'movingExpense',
        label: 'Settling-in expenses/moving',
      });
    });

    it('keeps the other lines as they are', () => {
      expect(lines().find((item) => item.key === 'adoption')).toEqual({
        key: 'adoption',
        label: 'adoption label',
        description: 'adoption description',
      });
    });

    it('shows private school even when the form opened at 0', () => {
      const result = linesForStaffType(usCategories, t, {
        isInternational: true,
        openedPrivateSchoolAmount: '0',
      });

      expect(keys(result)).toContain('nonCollegePrivateSchool');
    });

    it('skips a line that is not in the list', () => {
      const result = linesForStaffType(
        usCategories.filter(({ key }) => key !== 'adoption'),
        t,
        { isInternational: true },
      );

      expect(keys(result)).toHaveLength(14);
      expect(keys(result)).not.toContain('adoption');
    });
  });

  describe('linesForStaffType for US staff', () => {
    const usLines = (openedPrivateSchoolAmount?: string | number) =>
      keys(
        linesForStaffType(usCategories, t, {
          isInternational: false,
          openedPrivateSchoolAmount,
        }),
      );

    it.each([undefined, '', '0', 0, '-5', 'abc'])(
      'hides private school when the form opened with %p',
      (amount) => {
        expect(usLines(amount)).toEqual(
          keys(usCategories).filter((key) => key !== 'nonCollegePrivateSchool'),
        );
      },
    );

    it.each(['250', 250, '0.01'])(
      'shows private school in the US order when the form opened with %p',
      (amount) => {
        expect(usLines(amount)).toEqual(keys(usCategories));
      },
    );

    it('keeps the US names and descriptions', () => {
      const result = linesForStaffType(usCategories, t, {
        isInternational: false,
      });

      expect(result.find((item) => item.key === 'seminary')).toEqual({
        key: 'seminary',
        label: 'seminary label',
        description: 'seminary description',
      });
    });
  });
});
