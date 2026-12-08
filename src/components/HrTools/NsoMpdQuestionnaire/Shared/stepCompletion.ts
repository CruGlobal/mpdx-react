import { NewStaffQuestionnaireVariantEnum } from 'src/graphql/types.generated';
import { safeProgressRatio } from '../../Shared/helpers/safeProgressRatio';
import { NsoMpdQuestionnaireStepEnum } from '../NsoMpdQuestionnaireHelper';
import { NewStaffQuestionnaireQuery } from './NewStaffQuestionnaire.generated';
import { solidMonthlySupportFollowsReport } from './helpers/solidMonthlySupportFollowsReport';

type NewStaffQuestionnaire =
  NewStaffQuestionnaireQuery['newStaffQuestionnaire'];
type QuestionnaireField = keyof NonNullable<NewStaffQuestionnaire>;

// The Summary step is a review step, so only these four data-entry steps count toward completion.
const steps: NsoMpdQuestionnaireStepEnum[] = [
  NsoMpdQuestionnaireStepEnum.PersonalInformation,
  NsoMpdQuestionnaireStepEnum.MinistryInformation,
  NsoMpdQuestionnaireStepEnum.FinancialInformation,
  NsoMpdQuestionnaireStepEnum.NsoInformation,
];

const stepRequiredFields: Record<string, QuestionnaireField[]> = {
  // Personal Information is a read-only review step, so it has no fields the user must fill in.
  [NsoMpdQuestionnaireStepEnum.PersonalInformation]: [],
  [NsoMpdQuestionnaireStepEnum.MinistryInformation]: [
    'ministryName',
    'ministryLocation',
    'geographicLocation',
    'assignmentType',
  ],
  [NsoMpdQuestionnaireStepEnum.FinancialInformation]: [
    'studentLoanMonthlyPayment',
    'carLoanMonthlyPayment',
    'creditCardDebtMonthlyPayment',
  ],
  [NsoMpdQuestionnaireStepEnum.NsoInformation]: [
    'nsoHousing',
    'nsoSessions',
    'nsoSpecialNeedsSupportReceived',
  ],
};

// Extra Financial-step fields that only certain variants require.
const variantRequiredFields: Partial<
  Record<NewStaffQuestionnaireVariantEnum, QuestionnaireField[]>
> = {
  [NewStaffQuestionnaireVariantEnum.Sosa]: ['healthcareDependentsCount'],
  [NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff]: [
    'spouseRequestedAnnualSalary',
    'spouseContribution403bPercentage',
    'spouseMhaAmount',
    'solidMonthlySupport',
    'staffConferenceTransfer',
    'accountTransfers',
  ],
};

// Fields only some questionnaires require: the variant's Financial fields, and the childcare
// question when the training offers childcare.
const getConditionalFields = (
  step: NsoMpdQuestionnaireStepEnum,
  questionnaire: NonNullable<NewStaffQuestionnaire>,
): QuestionnaireField[] => {
  switch (step) {
    case NsoMpdQuestionnaireStepEnum.FinancialInformation:
      return (variantRequiredFields[questionnaire.variant] ?? []).filter(
        (field) =>
          field !== 'solidMonthlySupport' ||
          !solidMonthlySupportFollowsReport(questionnaire),
      );
    case NsoMpdQuestionnaireStepEnum.NsoInformation:
      return questionnaire.childcareOffered ? ['childcareChildrenCount'] : [];
    default:
      return [];
  }
};

// 0 and false are valid answers, only null, undefined, and empty strings count as missing.
const isFieldFilled = (value: unknown): boolean =>
  value !== null && value !== undefined && value !== '';

const getRequiredFields = (
  step: NsoMpdQuestionnaireStepEnum,
  questionnaire: NonNullable<NewStaffQuestionnaire>,
): QuestionnaireField[] => [
  ...(stepRequiredFields[step] ?? []),
  ...getConditionalFields(step, questionnaire),
];

export const isStepComplete = (
  step: NsoMpdQuestionnaireStepEnum,
  questionnaire: NewStaffQuestionnaire,
): boolean =>
  !!questionnaire &&
  getRequiredFields(step, questionnaire).every((field) =>
    isFieldFilled(questionnaire[field]),
  );

export const getIncompleteSteps = (
  questionnaire: NewStaffQuestionnaire,
): NsoMpdQuestionnaireStepEnum[] =>
  steps.filter((step) => !isStepComplete(step, questionnaire));

export const getCompletionPercentage = (
  questionnaire: NewStaffQuestionnaire,
): number => {
  if (!questionnaire) {
    return 0;
  }

  const completeCount = steps.filter((step) =>
    isStepComplete(step, questionnaire),
  ).length;
  return Math.round(safeProgressRatio(completeCount, steps.length) * 100);
};
