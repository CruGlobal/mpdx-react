import { NewStaffQuestionnaireQuery } from '../NewStaffQuestionnaire.generated';

/**
 * A submitted questionnaire with no saved solid monthly support kept the 14 Month Report amount,
 * so the blank answer counts as answered. One the deadline locked before it was submitted is just
 * unanswered.
 */
export const solidMonthlySupportFollowsReport = (
  questionnaire: NewStaffQuestionnaireQuery['newStaffQuestionnaire'],
): boolean => {
  if (!questionnaire?.completed) {
    return false;
  }
  return (questionnaire.solidMonthlySupport ?? null) === null;
};
