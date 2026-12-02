import { useMemo } from 'react';
import { NewStaffQuestionnaireVariantEnum } from 'src/graphql/types.generated';
import { useCalculatedSolidMonthlySupportQuery } from '../CalculatedSolidMonthlySupport.generated';
import { NewStaffQuestionnaire } from '../NsoMpdQuestionnaireContext';

export interface SolidMonthlySupportPrefill {
  questionnaire: NewStaffQuestionnaire;
  /** Whether the answer shown is the 14 Month Report amount rather than a saved one. */
  solidMonthlySupportPrefilled: boolean;
}

interface LoadedSolidMonthlySupportPrefill extends SolidMonthlySupportPrefill {
  /** Whether the field waits on the report before it can show the prefill. */
  solidMonthlySupportLoading: boolean;
}

/**
 * Shows an unanswered solid monthly support question prefilled with the 14 Month Report amount.
 * The prefill is display only: it is saved only when the staff member changes it, so an unchanged
 * answer leaves the goal following the report.
 */
export const withSolidMonthlySupportPrefill = (
  questionnaire: NewStaffQuestionnaire,
  calculatedSolidMonthlySupport: number | null | undefined,
): SolidMonthlySupportPrefill => {
  if (!questionnaire || typeof calculatedSolidMonthlySupport !== 'number') {
    return { questionnaire, solidMonthlySupportPrefilled: false };
  }
  if ((questionnaire.solidMonthlySupport ?? null) !== null) {
    return { questionnaire, solidMonthlySupportPrefilled: false };
  }
  return {
    questionnaire: {
      ...questionnaire,
      solidMonthlySupport: calculatedSolidMonthlySupport,
    },
    solidMonthlySupportPrefilled: true,
  };
};

/**
 * Loads the 14 Month Report amount in its own unbatched query, so a report error or timeout only
 * loses the prefill. Only the senior staff spouse variant is asked, and a read-only questionnaire
 * shows what was saved, so neither runs the report. `solidMonthlySupportLoading` holds an
 * unanswered field until the report settles, so the prefill never replaces an answer someone is
 * typing, while the rest of the form is ready.
 */
export const useSolidMonthlySupportPrefill = (
  accountListId: string,
  questionnaire: NewStaffQuestionnaire | undefined,
  readOnly: boolean,
): LoadedSolidMonthlySupportPrefill => {
  const asked =
    questionnaire?.variant ===
    NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff;

  const { data, loading } = useCalculatedSolidMonthlySupportQuery({
    variables: { accountListId },
    skip: readOnly || !asked,
    context: { doNotBatch: true },
  });
  const calculatedSolidMonthlySupport = readOnly
    ? null
    : data?.newStaffQuestionnaire?.calculatedSolidMonthlySupport;

  const prefill = useMemo(
    () =>
      withSolidMonthlySupportPrefill(
        questionnaire ?? null,
        calculatedSolidMonthlySupport,
      ),
    [questionnaire, calculatedSolidMonthlySupport],
  );

  return {
    ...prefill,
    solidMonthlySupportLoading:
      loading && (questionnaire?.solidMonthlySupport ?? null) === null,
  };
};
