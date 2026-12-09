import { DateTime } from 'luxon';
import { useTranslation } from 'react-i18next';
import { useLocale } from 'src/hooks/useLocale';
import { currencyFormat } from 'src/lib/intlFormat';
import { useAdditionalSalaryRequest } from './AdditionalSalaryRequestContext';
import {
  CompleteFormCategory,
  linesForStaffType,
} from './internationalAsrFields';

export const useCompleteFormCategories = (
  // The private school amount the form opened with
  openedPrivateSchoolAmount?: string | number,
): CompleteFormCategory[] => {
  const { t } = useTranslation();
  const locale = useLocale();
  const currency = 'USD';

  const { currentYear, salaryInfo, requestData, isInternational } =
    useAdditionalSalaryRequest();
  // The API knows which year the request counts for (next year after the
  // year-end cutoff), so prefer it over the browser's year
  const labelYear =
    requestData?.latestAdditionalSalaryRequest?.asrYear ??
    currentYear ??
    DateTime.now().year;

  // The person's maximum: international or US
  const max = (int?: number | null, uss?: number | null) =>
    currencyFormat((isInternational ? int : uss) ?? 0, currency, locale);

  const categories: CompleteFormCategory[] = [
    {
      key: 'currentYearSalaryNotReceived',
      label: t(
        "Current year's ({{year}}) salary not received due to inadequate support",
        { year: labelYear },
      ),
      description: t(
        'i.e. short paychecks-no approval is needed so section B does not need to be filled out.',
      ),
    },
    {
      key: 'previousYearSalaryNotReceived',
      label: t(
        "Previous year's ({{year}}) salary not received due to inadequate support",
        { year: labelYear - 1 },
      ),
    },
    {
      key: 'additionalSalaryWithinMax',
      label: t(
        'Additional salary not exceeding your Maximum Allowable Salary level',
      ),
    },
    {
      key: 'adoption',
      label: t('Adoption'),
      description: t('{{max}} Maximum, per adoption, not per year', {
        max: max(salaryInfo?.maxAdoptionInt, salaryInfo?.maxAdoptionUss),
      }),
    },
    {
      key: 'counselingNonMedical',
      label: t(
        'Counseling that is not for the treatment of a medical condition',
      ),
      description: t('i.e. marital, family or spiritual issues'),
    },
    {
      key: 'healthcareExpensesExceedingLimit',
      label: t('Healthcare expenses that exceed the annual reimbursable limit'),
    },
    {
      key: 'babysittingMinistryEvents',
      label: t('Babysitting for ministry meetings, training, and retreats'),
    },
    {
      key: 'childrenMinistryTripExpenses',
      label: t("Children's expenses on a ministry trip"),
      description: t('Support raising, Staff Conference, etc.'),
    },
    {
      key: 'childrenCollegeEducation',
      label: t("Children's college education"),
      description: t('{{max}} Maximum per year, per child', {
        max: max(salaryInfo?.maxCollegeInt, salaryInfo?.maxCollegeUss),
      }),
    },
    {
      key: 'nonCollegePrivateSchool',
      label: t('Non-College Private School Expenses'),
    },
    { key: 'movingExpense', label: t('Moving Expense') },
    {
      key: 'seminary',
      label: t('Seminary'),
      description: t('For full-time seminary staff'),
    },
    {
      key: 'housingDownPayment',
      label: t('Housing Down Payment'),
      description: t('Maximum amount is {{max}} for primary home', {
        max: max(
          salaryInfo?.maxHousingDownPaymentInt,
          salaryInfo?.maxHousingDownPaymentUss,
        ),
      }),
    },
    {
      key: 'autoPurchase',
      label: t('Auto purchase'),
      description: t('Maximum amount is {{max}}', {
        max: max(
          salaryInfo?.maxAutoPurchaseInt,
          salaryInfo?.maxAutoPurchaseUss,
        ),
      }),
    },
    {
      key: 'expensesNotApprovedWithin90Days',
      label: t('Reimbursable expenses that were not approved within 90 days'),
    },
  ];

  return linesForStaffType(categories, t, {
    isInternational,
    openedPrivateSchoolAmount,
  });
};
