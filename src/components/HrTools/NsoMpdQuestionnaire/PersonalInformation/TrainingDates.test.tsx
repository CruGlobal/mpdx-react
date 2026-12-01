import { render } from '__tests__/util/testingLibraryReactMock';
import { NsoMpdQuestionnaireTestWrapper } from '../NsoMpdQuestionnaireTestWrapper';
import { useNsoMpdQuestionnaire } from '../Shared/NsoMpdQuestionnaireContext';
import { TrainingDates } from './TrainingDates';

/** Shows once the questionnaire query has answered. */
const LoadedProbe: React.FC = () => {
  const { questionnaire } = useNsoMpdQuestionnaire();
  return questionnaire ? <span>loaded</span> : null;
};

const deadline = '2027-01-20T22:00:00Z';

const renderDates = (
  questionnaire: Partial<{
    trainingName: string | null;
    trainingStartDate: string | null;
    deadline: string | null;
    locked: boolean;
    completed: boolean;
  }>,
) =>
  render(
    <NsoMpdQuestionnaireTestWrapper newStaffQuestionnaire={questionnaire}>
      <TrainingDates />
      <LoadedProbe />
    </NsoMpdQuestionnaireTestWrapper>,
  );

describe('TrainingDates', () => {
  it('shows the training and when it starts', async () => {
    const { findByText, getByText } = renderDates({
      trainingName: 'Winter NSO 2027',
      trainingStartDate: '2027-01-05',
    });

    expect(await findByText('Winter NSO 2027')).toBeInTheDocument();
    expect(getByText('Starting on Jan 5, 2027')).toBeInTheDocument();
  });

  it('drops a trailing "Only" from the training name', async () => {
    const { findByText } = renderDates({
      trainingName: 'Winter 2027 NSO Only',
      trainingStartDate: '2027-01-05',
    });

    expect(await findByText('Winter 2027 NSO')).toBeInTheDocument();
  });

  it('leaves out the start date when there is no training name', async () => {
    const { findByText, queryByText } = renderDates({
      trainingName: null,
      trainingStartDate: '2027-01-05',
    });
    await findByText('loaded');

    expect(queryByText(/Starting on/)).not.toBeInTheDocument();
  });

  it('leaves out the training when it has no start date', async () => {
    const { findByText, queryByText } = renderDates({
      trainingName: 'Winter NSO 2027',
      trainingStartDate: null,
    });
    await findByText('loaded');

    expect(queryByText('Winter NSO 2027')).not.toBeInTheDocument();
    expect(queryByText(/Starting on/)).not.toBeInTheDocument();
  });

  it('shows when the form is due, in Eastern time', async () => {
    const { findByText, getByText } = renderDates({ deadline });

    expect(await findByText('Complete this form by')).toBeInTheDocument();
    expect(getByText('Jan 20, 2027, 5:00 PM EST')).toBeInTheDocument();
  });

  it.each([
    ['there is no deadline', { deadline: null }],
    ['it is locked', { deadline, locked: true }],
    ['it was submitted', { deadline, completed: true }],
  ])('leaves out the due date when %s', async (_, questionnaire) => {
    const { findByText, queryByText } = renderDates(questionnaire);
    await findByText('loaded');

    expect(queryByText('Complete this form by')).not.toBeInTheDocument();
  });
});
