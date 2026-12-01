import { render } from '__tests__/util/testingLibraryReactMock';
import { NewStaffQuestionnaireVariantEnum } from 'src/graphql/types.generated';
import { NsoMpdQuestionnaireTestWrapper } from '../NsoMpdQuestionnaireTestWrapper';
import { Summary } from './Summary';

describe('Summary solid monthly support', () => {
  it('shows the 14 Month Report amount a senior staff spouse left as prefilled', async () => {
    const { findByRole } = render(
      <NsoMpdQuestionnaireTestWrapper
        newStaffQuestionnaire={{
          variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
          solidMonthlySupport: null,
          calculatedSolidMonthlySupport: 7000,
        }}
      >
        <Summary />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    const row = (
      await findByRole('rowheader', { name: 'Solid monthly support raised' })
    ).closest('tr');
    expect(row).toHaveTextContent('$7,000');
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
