import { render, waitFor } from '__tests__/util/testingLibraryReactMock';
import { NewStaffQuestionnaireVariantEnum } from 'src/graphql/types.generated';
import { NsoMpdQuestionnaireTestWrapper } from '../NsoMpdQuestionnaireTestWrapper';
import { Summary } from './Summary';

const findSolidSupportRow = async (
  findByRole: ReturnType<typeof render>['findByRole'],
) =>
  (
    await findByRole('rowheader', { name: 'Solid monthly support raised' })
  ).closest('tr');

describe('Summary solid monthly support', () => {
  it('shows the 14 Month Report amount a senior staff spouse left as prefilled', async () => {
    const { findByRole } = render(
      <NsoMpdQuestionnaireTestWrapper
        calculatedSolidMonthlySupport={7000}
        newStaffQuestionnaire={{
          variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
          solidMonthlySupport: null,
        }}
      >
        <Summary />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    const row = await findSolidSupportRow(findByRole);
    await waitFor(() => expect(row).toHaveTextContent('$7,000'));
  });

  it('says a blank answer follows the report, without the live amount, once submitted', async () => {
    const mutationSpy = jest.fn();
    const { findByRole } = render(
      <NsoMpdQuestionnaireTestWrapper
        onCall={mutationSpy}
        calculatedSolidMonthlySupport={7000}
        newStaffQuestionnaire={{
          variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
          completed: true,
          completedAt: '2026-11-10T12:00:00Z',
          solidMonthlySupport: null,
        }}
      >
        <Summary />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    expect(await findSolidSupportRow(findByRole)).toHaveTextContent(
      'From the 14 Month Report',
    );
    expect(mutationSpy).not.toHaveGraphqlOperation(
      'CalculatedSolidMonthlySupport',
    );
  });

  it('shows a blank answer as unanswered when the deadline locked it before it was submitted', async () => {
    const { findByRole } = render(
      <NsoMpdQuestionnaireTestWrapper
        calculatedSolidMonthlySupport={7000}
        newStaffQuestionnaire={{
          variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
          completed: false,
          locked: true,
          solidMonthlySupport: null,
        }}
      >
        <Summary />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    const row = await findSolidSupportRow(findByRole);
    expect(row).toHaveTextContent('No value provided');
    expect(row).not.toHaveTextContent('From the 14 Month Report');
  });

  describe('when an MPD coach changed the goal amount', () => {
    const coachNote = 'Your MPD coach updated this amount.';

    const renderSummary = (
      newStaffQuestionnaire: Parameters<
        typeof NsoMpdQuestionnaireTestWrapper
      >[0]['newStaffQuestionnaire'],
    ) =>
      render(
        <NsoMpdQuestionnaireTestWrapper
          calculatedSolidMonthlySupport={7000}
          newStaffQuestionnaire={{
            variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
            completed: true,
            completedAt: '2026-11-10T12:00:00Z',
            solidMonthlySupport: 6500,
            solidMonthlySupportOverridden: true,
            ...newStaffQuestionnaire,
          }}
        >
          <Summary />
        </NsoMpdQuestionnaireTestWrapper>,
      );

    it('shows the staff answer as is with a note once submitted', async () => {
      const { findByRole } = renderSummary({});

      const row = await findSolidSupportRow(findByRole);
      expect(row).toHaveTextContent('$6,500');
      expect(row).toHaveTextContent(coachNote);
    });

    it('adds the note to a blank answer that kept the report amount', async () => {
      const { findByRole } = renderSummary({ solidMonthlySupport: null });

      const row = await findSolidSupportRow(findByRole);
      expect(row).toHaveTextContent('From the 14 Month Report');
      expect(row).toHaveTextContent(coachNote);
    });

    it('leaves the note off while the questionnaire can still be edited', async () => {
      const { findByRole } = renderSummary({
        completed: false,
        completedAt: null,
      });

      const row = await findSolidSupportRow(findByRole);
      expect(row).toHaveTextContent('$6,500');
      expect(row).not.toHaveTextContent(coachNote);
    });

    it('leaves the note off when the coach did not change it', async () => {
      const { findByRole } = renderSummary({
        solidMonthlySupportOverridden: false,
      });

      const row = await findSolidSupportRow(findByRole);
      expect(row).toHaveTextContent('$6,500');
      expect(row).not.toHaveTextContent(coachNote);
    });
  });

  it('leaves the row out for a variant that is not asked', async () => {
    const { findByRole, queryByRole } = render(
      <NsoMpdQuestionnaireTestWrapper
        newStaffQuestionnaire={{
          variant: NewStaffQuestionnaireVariantEnum.SingleMarried,
        }}
      >
        <Summary />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    await findByRole('heading', { level: 6, name: 'Financial Information' });
    expect(
      queryByRole('rowheader', { name: 'Solid monthly support raised' }),
    ).not.toBeInTheDocument();
  });
});
