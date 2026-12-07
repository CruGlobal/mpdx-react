import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { NsoDetails } from 'src/components/HrTools/NsoMpdQuestionnaire/NsoInformation/NsoDetails';
import {
  NsoMpdQuestionnaireTestWrapper,
  NsoMpdQuestionnaireTestWrapperProps,
} from 'src/components/HrTools/NsoMpdQuestionnaire/NsoMpdQuestionnaireTestWrapper';
import { Summary } from 'src/components/HrTools/NsoMpdQuestionnaire/Summary/Summary';
import {
  GoalCalculationRole,
  NewStaffQuestionnaireNsoHousingEnum,
  NewStaffQuestionnaireNsoSessionsEnum,
  NewStaffQuestionnaireVariantEnum,
} from 'src/graphql/types.generated';

const CHILDCARE_QUESTION =
  'If you are a parent with children in Childcare, please enter how many.';

/** Every required answer on every step, except childcare. */
const answeredExceptChildcare = {
  variant: NewStaffQuestionnaireVariantEnum.SingleMarried,
  spouseJoining: true,
  ministryName: 'Campus Ministry',
  ministryLocation: 'University',
  geographicLocation: 'Miami, FL',
  assignmentType: GoalCalculationRole.Field,
  studentLoanMonthlyPayment: 0,
  carLoanMonthlyPayment: 0,
  creditCardDebtMonthlyPayment: 0,
  nsoHousing: NewStaffQuestionnaireNsoHousingEnum.FamilyRoom,
  nsoSessions: NewStaffQuestionnaireNsoSessionsEnum.Nso,
  nsoSpecialNeedsSupportReceived: 0,
  childcareChildrenCount: null,
};

// Built as variables so the new field rides along on today's mock types.
const questionnaire = (
  childcareOffered: boolean,
  childcareChildrenCount: number | null = null,
) => {
  const overrides = {
    ...answeredExceptChildcare,
    childcareOffered,
    childcareChildrenCount,
  };
  return overrides;
};

type WrapperProps = Omit<NsoMpdQuestionnaireTestWrapperProps, 'children'>;

const NsoStep: React.FC<WrapperProps> = (props) => (
  <NsoMpdQuestionnaireTestWrapper {...props}>
    <NsoDetails />
  </NsoMpdQuestionnaireTestWrapper>
);

const SummaryStep: React.FC<WrapperProps> = (props) => (
  <NsoMpdQuestionnaireTestWrapper {...props}>
    <Summary />
  </NsoMpdQuestionnaireTestWrapper>
);

/** The housing answer only shows once the questionnaire has loaded. */
const waitForLoad = async (screen: ReturnType<typeof render>) =>
  waitFor(() =>
    expect(
      screen.getByRole('radio', {
        name: 'Family with children in hotel/suite dorm room',
      }),
    ).toBeChecked(),
  );

describe('MPDX-10455 Questionnaire: childcare only when the training offers it', () => {
  it('AC5: hides the childcare question when the training does not offer childcare', async () => {
    const screen = render(
      <NsoStep newStaffQuestionnaire={questionnaire(false)} />,
    );
    await waitForLoad(screen);

    expect(
      screen.queryByRole('spinbutton', { name: CHILDCARE_QUESTION }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('radiogroup', {
        name: 'Which of the following describes your NSO housing?',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('radiogroup', {
        name: 'Which describes the sessions you are attending?',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('spinbutton', {
        name: 'How much special needs support have you already received for NSO?',
      }),
    ).toBeInTheDocument();
  });

  it('AC7: shows the childcare question when the training offers childcare', async () => {
    const screen = render(
      <NsoStep newStaffQuestionnaire={questionnaire(true)} />,
    );
    await waitForLoad(screen);

    expect(
      screen.getByRole('spinbutton', { name: CHILDCARE_QUESTION }),
    ).toBeInTheDocument();
  });

  it('AC6: the NSO step is complete without a childcare answer when childcare is not offered', async () => {
    const { findByRole, queryByRole } = render(
      <SummaryStep newStaffQuestionnaire={questionnaire(false)} />,
    );

    const submit = await findByRole('button', { name: 'Submit' });
    await waitFor(() => expect(submit).toBeEnabled());
    expect(queryByRole('alert')).not.toBeInTheDocument();
    expect(
      queryByRole('button', { name: 'NSO Information' }),
    ).not.toBeInTheDocument();
  });

  it('AC7: the NSO step stays incomplete without a childcare answer when childcare is offered', async () => {
    const { findByRole, getByRole } = render(
      <SummaryStep newStaffQuestionnaire={questionnaire(true)} />,
    );

    expect(
      await findByRole('button', { name: 'NSO Information' }),
    ).toBeInTheDocument();
    expect(getByRole('button', { name: 'Submit' })).toBeDisabled();
  });

  it('AC7: 0 counts as a childcare answer', async () => {
    const { findByRole, queryByRole } = render(
      <SummaryStep newStaffQuestionnaire={questionnaire(true, 0)} />,
    );

    const submit = await findByRole('button', { name: 'Submit' });
    await waitFor(() => expect(submit).toBeEnabled());
    expect(queryByRole('alert')).not.toBeInTheDocument();
  });

  it('AC8: Summary has no Childcare children row when childcare is not offered', async () => {
    const { findByRole, queryByText } = render(
      <SummaryStep newStaffQuestionnaire={questionnaire(false, 2)} />,
    );

    const submit = await findByRole('button', { name: 'Submit' });
    await waitFor(() => expect(submit).toBeEnabled());
    expect(queryByText('Childcare children')).not.toBeInTheDocument();
  });

  it('AC8: Summary shows the Childcare children row when childcare is offered', async () => {
    const { findByText, getByText } = render(
      <SummaryStep newStaffQuestionnaire={questionnaire(true, 2)} />,
    );

    const label = await findByText('Childcare children');
    expect(label).toBeInTheDocument();
    await waitFor(() =>
      expect(label.closest('tr, li, div')).toHaveTextContent('2'),
    );
    expect(getByText('Childcare children')).toBeInTheDocument();
  });
});
