import { useHcmQuery } from 'src/components/HrTools/Shared/HcmData/Hcm.generated';
import { HANDLED_HCM_ERROR_CODES } from 'src/components/HrTools/Shared/HcmData/hcmPersonNotFound';
import { useIneligibleByGroup } from './useIneligibleByGroup';

// The menu and the pages hide the form on an HCM error, so none of them toast it
const SUPPRESSED_HCM_ERROR_CODES = [
  'HCM_UNAVAILABLE',
  ...HANDLED_HCM_ERROR_CODES,
];

/** Reads the API's switch for new staff from HCM; false while loading or failed */
const useApiEligible = (skip: boolean) => {
  const { data, loading, error } = useHcmQuery({
    skip,
    context: { suppressErrorCodes: SUPPRESSED_HCM_ERROR_CODES },
  });

  if (error) {
    return { apiEligible: false, hcmPending: false };
  }
  // Refetches report loading too, so only count a load that has no data yet
  const hcmPending = loading && !data;
  return {
    apiEligible: data?.hcm[0]?.newStaffSalaryRequestEligible === true,
    hcmPending,
  };
};

/**
 * One gate for every New Staff Salary Calculation Form entry point.
 *
 * The user's base group must be New Staff, and HCM must report
 * `newStaffSalaryRequestEligible`. The API reports false for everyone while its
 * `new_staff_salary_request` switch is off. HCM is only asked for new staff,
 * through the shared `Hcm` query: it has no id, so a second `hcm` query could
 * overwrite the list the other HR Tools pages read. While HCM loads, or after
 * it fails, the form stays hidden.
 *
 * It does not use `useReportsDisabled`, because that hides tools until the user
 * confirms their staff group, and new staff often reach NSO before doing that
 * (the NSO MPD Questionnaire skips that check for the same reason).
 */
export function useNsSalaryCalculatorAccess(): {
  canUseNsSalaryCalculator: boolean;
  loading: boolean;
} {
  const { inNsSalaryCalcIneligibleGroup, userPending } = useIneligibleByGroup();
  const { apiEligible, hcmPending } = useApiEligible(
    userPending || inNsSalaryCalcIneligibleGroup,
  );

  const reportsEnabled = process.env.DISABLE_NEW_REPORTS !== 'true';
  const eligible = apiEligible && !inNsSalaryCalcIneligibleGroup;

  return {
    canUseNsSalaryCalculator: reportsEnabled && eligible,
    loading: userPending || hcmPending,
  };
}
