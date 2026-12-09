import { TFunction } from 'react-i18next';

// The International ASR paper form differs from the US form in three lines.
// Defaults until Payroll answers (MPDX-10459): private school is for
// international staff only, with no maximum; Approved Graduate Studies is the
// Seminary amount renamed; Settling-in is the Moving Expense amount renamed.

// Lines only international staff see
export const internationalOnlyFields = ['nonCollegePrivateSchool'];

// The International form's line order
export const internationalFieldOrder = [
  'currentYearSalaryNotReceived',
  'previousYearSalaryNotReceived',
  'additionalSalaryWithinMax',
  'adoption',
  'counselingNonMedical',
  'healthcareExpensesExceedingLimit',
  'babysittingMinistryEvents',
  'childrenMinistryTripExpenses',
  'childrenCollegeEducation',
  'nonCollegePrivateSchool',
  'seminary',
  'housingDownPayment',
  'autoPurchase',
  'movingExpense',
  'expensesNotApprovedWithin90Days',
];

// Short names, used in error messages
export const getInternationalShortLabels = (
  t: TFunction,
): Record<string, string> => ({
  seminary: t('Graduate Studies'),
  movingExpense: t('Settling-in/Moving'),
});

// Names on the form
export const getInternationalLabels = (
  t: TFunction,
): Record<string, string> => ({
  seminary: t('Approved Graduate Studies'),
  movingExpense: t('Settling-in expenses/moving'),
});

export interface CompleteFormCategory {
  key: string;
  label: string;
  description?: string;
}

interface StaffTypeOptions {
  isInternational: boolean;
  // The private school amount the form opened with
  openedPrivateSchoolAmount?: string | number;
}

// International staff get the International form's lines, names and order.
// The relabeled lines drop their US description. US staff keep the US list,
// without the international-only lines unless the form opened with an amount
// in one, so they can see and clear it.
export const linesForStaffType = (
  categories: CompleteFormCategory[],
  t: TFunction,
  { isInternational, openedPrivateSchoolAmount }: StaffTypeOptions,
): CompleteFormCategory[] => {
  if (isInternational) {
    const labels = getInternationalLabels(t);
    return internationalFieldOrder.flatMap((key) => {
      const category = categories.find((item) => item.key === key);
      if (!category) {
        return [];
      }
      return labels[key] ? [{ key, label: labels[key] }] : [category];
    });
  }
  const hasOpenedAmount = Number(openedPrivateSchoolAmount) > 0;
  return categories.filter(
    ({ key }) => hasOpenedAmount || !internationalOnlyFields.includes(key),
  );
};
