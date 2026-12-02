import React from 'react';
import { render } from '__tests__/util/testingLibraryReactMock';
import { NsoMpdQuestionnaireTestWrapper } from 'src/components/HrTools/NsoMpdQuestionnaire/NsoMpdQuestionnaireTestWrapper';
import { Summary } from 'src/components/HrTools/NsoMpdQuestionnaire/Summary/Summary';
import { NewStaffQuestionnaireVariantEnum } from 'src/graphql/types.generated';

const TestComponent: React.FC = () => (
  <NsoMpdQuestionnaireTestWrapper
    newStaffQuestionnaire={{
      variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
      staffConferenceTransfer: 150,
      accountTransfers: 75,
    }}
  >
    <Summary />
  </NsoMpdQuestionnaireTestWrapper>
);

describe('MPDX-10438 summary: household staff conference and transfers', () => {
  it('AC5: labels the staff conference row as the household amount and shows it as money', async () => {
    const { findByRole } = render(<TestComponent />);

    const header = await findByRole('rowheader', {
      name: 'Household staff conference monthly set-aside',
    });
    expect(header.closest('tr')).toHaveTextContent('$150');
  });

  it('AC5: labels the account transfers row as the household amount and shows it as money', async () => {
    const { findByRole } = render(<TestComponent />);

    const header = await findByRole('rowheader', {
      name: 'Household monthly account transfers',
    });
    expect(header.closest('tr')).toHaveTextContent('$75');
  });

  it('AC5: drops the old labels', async () => {
    const { findByRole, queryByRole } = render(<TestComponent />);

    await findByRole('rowheader', {
      name: 'Household monthly account transfers',
    });
    expect(
      queryByRole('rowheader', { name: 'Staff conference monthly set-aside' }),
    ).not.toBeInTheDocument();
    expect(
      queryByRole('rowheader', { name: 'Monthly account transfers' }),
    ).not.toBeInTheDocument();
  });
});
