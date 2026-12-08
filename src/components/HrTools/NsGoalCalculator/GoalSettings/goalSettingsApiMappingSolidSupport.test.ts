import { gqlMock } from '__tests__/util/graphqlMocking';
import { NewStaffQuestionnaireMaritalStatusEnum } from 'src/graphql/types.generated';
import {
  NewStaffGoalCalculationFieldsFragment,
  NewStaffGoalCalculationFieldsFragmentDoc,
} from './NewStaffGoalCalculation.generated';
import {
  calculationToFormValues,
  formValuesToAttributes,
} from './goalSettingsApiMapping';

const calculation = (solidMonthlySupport: number | null) =>
  gqlMock<NewStaffGoalCalculationFieldsFragment>(
    NewStaffGoalCalculationFieldsFragmentDoc,
    {
      mocks: {
        maritalStatus: NewStaffQuestionnaireMaritalStatusEnum.Single,
        spouseJoining: null,
        solidMonthlySupport,
      },
    },
  );

describe('Goal Settings solid monthly support mapping', () => {
  it('shows a stored amount and leaves a blank one empty', () => {
    expect(calculationToFormValues(calculation(5000)).solidMonthlySupport).toBe(
      5000,
    );
    expect(calculationToFormValues(calculation(null)).solidMonthlySupport).toBe(
      '',
    );
  });

  it('sends a blank field as null so line 17 goes back to the calculated amount', () => {
    const values = calculationToFormValues(calculation(5000));

    expect(
      formValuesToAttributes({ ...values, solidMonthlySupport: '' })
        .solidMonthlySupport,
    ).toBeNull();
  });

  it('sends the amount for every household, not only senior staff spouses', () => {
    const values = calculationToFormValues(calculation(null));

    expect(
      formValuesToAttributes({ ...values, solidMonthlySupport: 0 })
        .solidMonthlySupport,
    ).toBe(0);
  });
});
