import { DateTime } from 'luxon';
import { useLocale } from 'src/hooks/useLocale';
import { dateFormatShort } from 'src/lib/intlFormat';
import { useEffectiveDateOptions } from '../EffectiveDateStep/useEffectiveDateOptions';
import { useSalaryCalculator } from '../SalaryCalculatorContext/SalaryCalculatorContext';

/** Uses `effectiveDate` when given, and the calculation's effective date otherwise */
export const useEffectivePaycheckDate = (
  effectiveDate?: string | null,
): string | null => {
  const { calculation } = useSalaryCalculator();
  const dateOptions = useEffectiveDateOptions();
  const locale = useLocale();
  const date = effectiveDate ?? calculation?.effectiveDate;

  if (!dateOptions) {
    return null;
  }

  const optionLabel = dateOptions.find(
    (option) => option.value === date,
  )?.shortLabel;
  if (optionLabel) {
    return optionLabel;
  }

  // Approval drops the request's own pay period from the pick list
  if (
    date &&
    date === calculation?.effectiveDate &&
    calculation.effectivePaycheckDate
  ) {
    return dateFormatShort(
      DateTime.fromISO(calculation.effectivePaycheckDate),
      locale,
    );
  }

  return null;
};
