import { render } from '__tests__/util/testingLibraryReactMock';
import { NewStaffQuestionnaireVariantEnum } from 'src/graphql/types.generated';
import { NsoMpdQuestionnaireTestWrapper } from '../NsoMpdQuestionnaireTestWrapper';
import { Summary } from './Summary';

describe('Summary household transfers', () => {
  it('shows the household staff conference and account transfer rows', async () => {
    const { findByRole } = render(
      <NsoMpdQuestionnaireTestWrapper
        newStaffQuestionnaire={{
          variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
          staffConferenceTransfer: 150,
          accountTransfers: 75,
        }}
      >
        <Summary />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    expect(
      (
        await findByRole('rowheader', {
          name: 'Household staff conference monthly set-aside',
        })
      ).closest('tr'),
    ).toHaveTextContent('$150');
    expect(
      (
        await findByRole('rowheader', {
          name: 'Household monthly account transfers',
        })
      ).closest('tr'),
    ).toHaveTextContent('$75');
  });
});
