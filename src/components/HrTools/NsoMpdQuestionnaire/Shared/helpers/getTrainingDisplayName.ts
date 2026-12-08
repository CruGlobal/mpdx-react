/**
 * OneApp names end in "Only" ("Winter 2027 NSO Only"), but IBS + NSO attendees also get their goal
 * at NSO, so the questionnaire shows the name without it.
 */
export const getTrainingDisplayName = (
  trainingName: string | null | undefined,
): string | undefined => trainingName?.replace(/\s+only$/i, '');
