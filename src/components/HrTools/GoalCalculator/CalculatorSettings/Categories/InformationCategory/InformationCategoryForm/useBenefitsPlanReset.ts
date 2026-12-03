import { useEffect, useRef } from 'react';
import { useGoalCalculator } from 'src/components/HrTools/GoalCalculator/Shared/GoalCalculatorContext';
import {
  MpdGoalBenefitsConstantPlanEnum,
  MpdGoalBenefitsConstantSizeEnum,
} from 'src/graphql/types.generated';
import { useSaveField } from '../../Autosave/useSaveField';

export const useBenefitsPlanReset = (
  familySize: MpdGoalBenefitsConstantSizeEnum | null | undefined,
  benefitsPlan: MpdGoalBenefitsConstantPlanEnum | null | undefined,
  planOptions: Array<[MpdGoalBenefitsConstantPlanEnum, string]>,
) => {
  const {
    isReadOnly,
    constants: { loading: constantsLoading, unavailable: constantsUnavailable },
  } = useGoalCalculator();
  const saveField = useSaveField();
  // The benefits plan reset that is saving or has failed, so that a failed
  // save's rollback doesn't start the same reset again in a loop. Cleared once
  // the plan is valid again, so a later family size change can try once more
  const attemptedReset = useRef<string | null>(null);

  useEffect(() => {
    // Read-only goals reject mutations, so don't try to fix an incompatible
    // plan
    if (isReadOnly) {
      return;
    }
    // While the constants are loading (e.g. switching to a new calculation
    // year's constants) or unavailable (no constants are seeded for the year),
    // the plan options are empty, not invalid, so clearing the saved plan would
    // be silent data loss.
    if (constantsLoading || constantsUnavailable) {
      return;
    }

    // Clear benefits plan if it's not compatible with selected family size
    if (familySize && benefitsPlan) {
      const isPlanValid = planOptions.some(([plan]) => plan === benefitsPlan);
      if (isPlanValid) {
        attemptedReset.current = null;
      } else {
        const reset = `${familySize}:${benefitsPlan}`;
        if (attemptedReset.current === reset) {
          return;
        }
        attemptedReset.current = reset;

        // The global Apollo error link already shows and reports mutation errors.
        // Catch them here so RUM doesn't also log an unhandled rejection.
        saveField({ benefitsPlan: null })
          .then(() => {
            attemptedReset.current = null;
          })
          .catch(() => {});
      }
    }
  }, [
    isReadOnly,
    constantsLoading,
    constantsUnavailable,
    familySize,
    benefitsPlan,
    planOptions,
  ]);
};
