import { TFunction } from 'i18next';
import { DateTime } from 'luxon';
import { monthYearFormat } from 'src/lib/intlFormat';
import {
  IncomeExpensesAverages,
  IncomeExpensesMonth,
} from './IncomeExpensesChart/IncomeExpensesChart';
import { MonthlyPayrollSummaryQuery } from './MonthlyPayrollSummary.generated';

type MonthAmounts = Partial<
  Pick<
    MonthlyPayrollSummaryQuery['monthlyPayrollSummary'][number],
    'month' | 'contributions' | 'expenses' | 'net'
  >
>;

const isEmpty = (month: MonthAmounts) =>
  !month.contributions && !month.expenses;

// The API sends the months before someone joined as $0, so the empty months
// before their first activity are left out of the chart and the averages.
const firstActiveIndex = (months: MonthAmounts[]) =>
  months.findIndex((month) => !isEmpty(month));

export const toChartData = (
  months: MonthAmounts[],
  locale: string,
): IncomeExpensesMonth[] => {
  const firstActive = firstActiveIndex(months);
  return months.map((summary, index) => {
    const date = DateTime.fromISO(summary.month ?? '');
    const month = date.isValid
      ? monthYearFormat(date.month, date.year, locale)
      : '';
    const isoMonth = summary.month ?? '';
    if (firstActive < 0 || index < firstActive) {
      return { month, isoMonth, income: null, expenses: null, net: null };
    }
    return {
      month,
      isoMonth,
      income: summary.contributions ?? 0,
      expenses: summary.expenses ?? 0,
      net: summary.net ?? 0,
    };
  });
};

// Months with no amount (not synced) are left out so they don't drag the
// average down. A reported $0 counts.
const average = (values: Array<number | null | undefined>) => {
  const amounts = values.filter(
    (value): value is number => value !== null && value !== undefined,
  );
  if (amounts.length === 0) {
    return undefined;
  }
  return amounts.reduce((sum, value) => sum + value, 0) / amounts.length;
};

// The API's last row is the current month, still in progress, so it is left
// out, the same as the Dashboard's donation average. So are the empty months
// before the staff member's first activity.
const averagedMonths = (months: MonthAmounts[]) => {
  const finishedMonths = months.slice(0, -1);
  const firstActive = firstActiveIndex(finishedMonths);
  return firstActive < 0 ? [] : finishedMonths.slice(firstActive);
};

export const monthlyAverages = (
  months: MonthAmounts[],
): IncomeExpensesAverages => {
  const pastMonths = averagedMonths(months);
  return {
    income: average(pastMonths.map((month) => month.contributions)),
    expenses: average(pastMonths.map((month) => month.expenses)),
  };
};

const toDate = (month: MonthAmounts | undefined) =>
  DateTime.fromISO(month?.month ?? '');

// Blank when the API leaves a month unnamed
const formatMonths = (
  locale: string,
  options: Intl.DateTimeFormatOptions,
  start: DateTime,
  end = start,
) =>
  start.isValid && end.isValid
    ? new Intl.DateTimeFormat(locale, options).formatRange(
        start.toJSDate(),
        end.toJSDate(),
      )
    : '';

// Says which months the averages cover, e.g. "Monthly averages for the last
// 11 full months (Dec 2025 – Oct 2026). November is still in progress."
export const averagesNote = (
  t: TFunction,
  months: MonthAmounts[],
  locale: string,
): string => {
  if (months.length === 0) {
    return t('No data available.');
  }
  const pastMonths = averagedMonths(months);
  if (pastMonths.length === 0) {
    return t('Averages will show after your first full month.');
  }

  const options = {
    count: pastMonths.length,
    range: formatMonths(
      locale,
      { month: 'short', year: 'numeric' },
      toDate(pastMonths[0]),
      toDate(pastMonths.at(-1)),
    ),
    month: formatMonths(locale, { month: 'long' }, toDate(months.at(-1))),
  };
  // No empty months were left out before the first one averaged
  return pastMonths.length === months.length - 1
    ? t(
        'Monthly averages for the last {{count}} full months ({{range}}). {{month}} is still in progress.',
        options,
      )
    : t(
        'Monthly averages for the {{count}} full months on record ({{range}}). {{month}} is still in progress.',
        options,
      );
};
