import { NewStaffQuestionnaireVariantEnum } from 'src/graphql/types.generated';
import { NewStaffQuestionnaire } from '../NsoMpdQuestionnaireContext';
import { withSolidMonthlySupportPrefill } from './withSolidMonthlySupportPrefill';

const questionnaire = (
  overrides: Partial<NonNullable<NewStaffQuestionnaire>>,
): NewStaffQuestionnaire =>
  ({
    id: 'questionnaire-1',
    variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
    solidMonthlySupport: null,
    calculatedSolidMonthlySupport: 7000,
    ...overrides,
  }) as NewStaffQuestionnaire;

describe('withSolidMonthlySupportPrefill', () => {
  it('prefills an unanswered question with the 14 Month Report amount', () => {
    expect(
      withSolidMonthlySupportPrefill(questionnaire({}))?.solidMonthlySupport,
    ).toBe(7000);
  });

  it('keeps an answer the staff member entered', () => {
    expect(
      withSolidMonthlySupportPrefill(
        questionnaire({ solidMonthlySupport: 6500 }),
      )?.solidMonthlySupport,
    ).toBe(6500);
  });

  it('keeps an answer of 0', () => {
    expect(
      withSolidMonthlySupportPrefill(questionnaire({ solidMonthlySupport: 0 }))
        ?.solidMonthlySupport,
    ).toBe(0);
  });

  it('leaves the answer blank when there is no calculated amount', () => {
    expect(
      withSolidMonthlySupportPrefill(
        questionnaire({ calculatedSolidMonthlySupport: null }),
      )?.solidMonthlySupport,
    ).toBeNull();
  });

  it('passes a missing questionnaire through', () => {
    expect(withSolidMonthlySupportPrefill(null)).toBeNull();
  });
});
