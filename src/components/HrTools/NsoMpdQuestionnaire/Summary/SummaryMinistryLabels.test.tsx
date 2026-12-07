import { render } from '__tests__/util/testingLibraryReactMock';
import { GoalCalculationRole } from 'src/graphql/types.generated';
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

describe('Summary ministry labels', () => {
  it.each([
    [GoalCalculationRole.Field, 'Field (Campus Ministry)'],
    [GoalCalculationRole.Office, 'Office (Capacity)'],
  ])('shows the %s assignment type as "%s"', async (assignmentType, label) => {
    const { findByRole } = render(
      <TestComponent newStaffQuestionnaire={{ assignmentType }} />,
    );

    expect(
      await findByRole('row', { name: `Assignment type ${label}` }),
    ).toBeInTheDocument();
  });

  it.each([
    ['Field', 'Field (Campus Ministry)'],
    ['Office', 'Office (Capacity)'],
  ])('shows the "%s" ministry as "%s"', async (ministryName, label) => {
    const { findByRole } = render(
      <TestComponent newStaffQuestionnaire={{ ministryName }} />,
    );

    expect(
      await findByRole('row', { name: `Ministry ${label}` }),
    ).toBeInTheDocument();
  });
});
