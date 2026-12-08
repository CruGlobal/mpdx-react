import { NewStaffQuestionnaireVariantEnum } from 'src/graphql/types.generated';
import { NewStaffQuestionnaire } from '../NsoMpdQuestionnaireContext';
import { withSolidMonthlySupportPrefill } from './withSolidMonthlySupportPrefill';

const questionnaire = (
  overrides: Partial<NonNullable<NewStaffQuestionnaire>> = {},
): NewStaffQuestionnaire =>
  ({
    id: 'questionnaire-1',
    variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
    solidMonthlySupport: null,
    ...overrides,
  }) as NewStaffQuestionnaire;

describe('withSolidMonthlySupportPrefill', () => {
  it('prefills an unanswered question with the 14 Month Report amount', () => {
    const result = withSolidMonthlySupportPrefill(questionnaire(), 7000);

    expect(result.questionnaire?.solidMonthlySupport).toBe(7000);
    expect(result.solidMonthlySupportPrefilled).toBe(true);
  });

  it('keeps an answer the staff member entered', () => {
    const result = withSolidMonthlySupportPrefill(
      questionnaire({ solidMonthlySupport: 6500 }),
      7000,
    );

    expect(result.questionnaire?.solidMonthlySupport).toBe(6500);
    expect(result.solidMonthlySupportPrefilled).toBe(false);
  });

  it('keeps an answer of 0', () => {
    const result = withSolidMonthlySupportPrefill(
      questionnaire({ solidMonthlySupport: 0 }),
      7000,
    );

    expect(result.questionnaire?.solidMonthlySupport).toBe(0);
    expect(result.solidMonthlySupportPrefilled).toBe(false);
  });

  it('leaves the answer blank when there is no calculated amount', () => {
    const result = withSolidMonthlySupportPrefill(questionnaire(), null);

    expect(result.questionnaire?.solidMonthlySupport).toBeNull();
    expect(result.solidMonthlySupportPrefilled).toBe(false);
  });

  it('passes a missing questionnaire through', () => {
    expect(withSolidMonthlySupportPrefill(null, 7000)).toEqual({
      questionnaire: null,
      solidMonthlySupportPrefilled: false,
    });
  });
});
