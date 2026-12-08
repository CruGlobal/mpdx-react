import { waitFor, within } from '@testing-library/react';
import { render } from '__tests__/util/testingLibraryReactMock';
import {
  NsoMpdQuestionnaireTestWrapper,
  NsoMpdQuestionnaireTestWrapperProps,
} from '../NsoMpdQuestionnaireTestWrapper';
import { Summary } from './Summary';

const TestComponent: React.FC<
  Omit<NsoMpdQuestionnaireTestWrapperProps, 'children'>
> = (props) => (
  <NsoMpdQuestionnaireTestWrapper {...props}>
    <Summary />
  </NsoMpdQuestionnaireTestWrapper>
);

const childcareRow = (rowheader: HTMLElement) => {
  const row = rowheader.closest('tr');
  if (!row) {
    throw new Error('Childcare children is not in a table row');
  }
  return within(row);
};

/** Rows show blank until the questionnaire loads; the support amount marks the load. */
const waitForLoad = async (
  findByRole: ReturnType<typeof render>['findByRole'],
) => {
  const supportRow = await findByRole('rowheader', {
    name: 'Special needs support received',
  });
  await waitFor(() =>
    expect(supportRow.closest('tr')).toHaveTextContent('$500'),
  );
};

describe('Summary childcare row', () => {
  it('leaves out the row when the training does not offer childcare, even with a saved count', async () => {
    const { findByRole, queryByRole } = render(
      <TestComponent
        newStaffQuestionnaire={{
          childcareOffered: false,
          childcareChildrenCount: 2,
          nsoSpecialNeedsSupportReceived: 500,
        }}
      />,
    );

    await waitForLoad(findByRole);
    expect(
      queryByRole('rowheader', { name: 'Childcare children' }),
    ).not.toBeInTheDocument();
  });

  it('shows the saved count when the training offers childcare', async () => {
    const { findByRole } = render(
      <TestComponent
        newStaffQuestionnaire={{
          childcareOffered: true,
          childcareChildrenCount: 2,
        }}
      />,
    );

    const rowheader = await findByRole('rowheader', {
      name: 'Childcare children',
    });
    await waitFor(() =>
      expect(childcareRow(rowheader).getByRole('cell')).toHaveTextContent(
        /^2$/,
      ),
    );
  });

  it('flags a blank count when the training offers childcare', async () => {
    const { findByRole } = render(
      <TestComponent
        newStaffQuestionnaire={{
          childcareOffered: true,
          childcareChildrenCount: null,
          nsoSpecialNeedsSupportReceived: 500,
        }}
      />,
    );

    await waitForLoad(findByRole);
    const rowheader = await findByRole('rowheader', {
      name: 'Childcare children',
    });
    expect(
      childcareRow(rowheader).getByRole('cell', { name: 'No value provided' }),
    ).toBeInTheDocument();
  });
});
