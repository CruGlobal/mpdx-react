import { useMemo } from 'react';
import { NewStaffQuestionnaire } from '../NsoMpdQuestionnaireContext';

/**
 * Shows an unanswered solid monthly support question prefilled with the 14 Month Report amount.
 * The prefill is display only: it is saved only when the staff member changes it, so an unchanged
 * answer leaves the goal following the report.
 */
export const withSolidMonthlySupportPrefill = (
  questionnaire: NewStaffQuestionnaire,
): NewStaffQuestionnaire =>
  questionnaire && {
    ...questionnaire,
    solidMonthlySupport:
      questionnaire.solidMonthlySupport ??
      questionnaire.calculatedSolidMonthlySupport ??
      null,
  };

export const useSolidMonthlySupportPrefill = (
  questionnaire: NewStaffQuestionnaire | undefined,
): NewStaffQuestionnaire =>
  useMemo(
    () => withSolidMonthlySupportPrefill(questionnaire ?? null),
    [questionnaire],
  );
