import { useIneligibleByGroup } from './useIneligibleByGroup';

/**
 * One gate for every New Staff Salary Calculation Form entry point.
 *
 * It does not use `useReportsDisabled`, because that hides tools until the user
 * confirms their staff group, and new staff often reach NSO before doing that
 * (the NSO MPD Questionnaire skips that check for the same reason).
 */
export function useNsSalaryCalculatorAccess(): {
  canUseNsSalaryCalculator: boolean;
  loading: boolean;
} {
  const { inNsSalaryCalcIneligibleGroup, userLoading } = useIneligibleByGroup();

  return {
    canUseNsSalaryCalculator:
      process.env.DISABLE_NEW_REPORTS !== 'true' &&
      !inNsSalaryCalcIneligibleGroup,
    loading: userLoading,
  };
}
