import { NewStaffQuestionnaireQuery } from '../NewStaffQuestionnaire.generated';

/**
 * A submitted or locked questionnaire with no saved solid monthly support uses the 14 Month Report
 * amount, the same as the goal does, so the blank answer counts as answered.
 */
export const solidMonthlySupportFollowsReport = (
  questionnaire: NewStaffQuestionnaireQuery['newStaffQuestionnaire'],
): boolean => {
  if (!questionnaire?.completed && !questionnaire?.locked) {
    return false;
  }
  return (questionnaire.solidMonthlySupport ?? null) === null;
};
