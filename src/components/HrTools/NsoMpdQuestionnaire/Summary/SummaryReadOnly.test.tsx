import userEvent from '@testing-library/user-event';
import { render } from '__tests__/util/testingLibraryReactMock';
import { NsoMpdQuestionnaire } from '../NsoMpdQuestionnaire';
import { NsoMpdQuestionnaireTestWrapper } from '../NsoMpdQuestionnaireTestWrapper';
import { Summary } from './Summary';

// The default mock leaves the debt answers blank, so an editable Summary would flag missing info
const TestComponent: React.FC<{
  completed?: boolean;
  completedAt?: string | null;
  trainingName?: string | null;
  trainingStartDate?: string | null;
  children?: React.ReactNode;
}> = ({
  completed = true,
  completedAt = '2026-11-10T12:00:00Z',
  trainingName = 'Winter NSO 2027',
  trainingStartDate = '2027-01-05',
  children = <Summary />,
}) => (
  <NsoMpdQuestionnaireTestWrapper
    newStaffQuestionnaire={{
      completed,
      completedAt,
      trainingName,
      trainingStartDate,
    }}
  >
    {children}
  </NsoMpdQuestionnaireTestWrapper>
);

describe('Summary of a submitted questionnaire', () => {
  it('shows when it was submitted', async () => {
    const { findByText } = render(<TestComponent />);

    expect(await findByText('Submitted on 11/10/2026')).toBeInTheDocument();
  });

  it('says where they get their goal and how to reach the MPD Team', async () => {
    const { findByText, getByRole } = render(<TestComponent />);

    expect(
      await findByText(
        "You'll receive your support goal at Winter NSO 2027 that begins on Jan 5, 2027.",
      ),
    ).toBeInTheDocument();
    expect(getByRole('link', { name: 'Email the MPD Team.' })).toHaveAttribute(
      'href',
      'mailto:mpdhelp@cru.org',
    );
  });

  it('drops "Only" from the training name, since IBS attendees get their goal at NSO too', async () => {
    const { findByText } = render(
      <TestComponent trainingName="Winter 2027 NSO Only" />,
    );

    expect(
      await findByText(
        "You'll receive your support goal at Winter 2027 NSO that begins on Jan 5, 2027.",
      ),
    ).toBeInTheDocument();
  });

  it('leaves out the start date when the training has none', async () => {
    const { findByText } = render(<TestComponent trainingStartDate={null} />);

    expect(
      await findByText("You'll receive your support goal at Winter NSO 2027."),
    ).toBeInTheDocument();
  });

  it('still offers the MPD Team email when there is no training', async () => {
    const { findByRole, queryByText } = render(
      <TestComponent trainingName={null} trainingStartDate={null} />,
    );

    expect(
      await findByRole('link', { name: 'Email the MPD Team.' }),
    ).toBeInTheDocument();
    expect(queryByText(/support goal/)).not.toBeInTheDocument();
  });

  it('says it was submitted when the date is missing', async () => {
    const { findByText, queryByText } = render(
      <TestComponent completedAt={null} />,
    );

    expect(
      await findByText('This questionnaire has been submitted.'),
    ).toBeInTheDocument();
    expect(queryByText(/then select Submit to finish/)).not.toBeInTheDocument();
  });

  it('says it was submitted when the date cannot be read', async () => {
    const { findByText } = render(<TestComponent completedAt="not a date" />);

    expect(
      await findByText('This questionnaire has been submitted.'),
    ).toBeInTheDocument();
  });

  it('asks for review while not submitted, even with a submission date', async () => {
    const { findByText, getByText, queryByText } = render(
      <TestComponent completed={false} />,
    );
    await findByText('John Doe');

    expect(getByText(/then select Submit to finish/)).toBeInTheDocument();
    expect(queryByText('Submitted on 11/10/2026')).not.toBeInTheDocument();
  });

  it('does not call a questionnaire submitted when only the deadline locked it', async () => {
    const { findByText, queryByRole, queryByText } = render(
      <NsoMpdQuestionnaireTestWrapper
        newStaffQuestionnaire={{
          completed: false,
          locked: true,
          deadline: '2019-11-20T17:00:00Z',
        }}
      >
        <Summary />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    expect(
      await findByText(/The deadline for this questionnaire passed/),
    ).toBeInTheDocument();
    expect(
      queryByText('This questionnaire has been submitted.'),
    ).not.toBeInTheDocument();
    expect(queryByRole('button', { name: 'Submit' })).not.toBeInTheDocument();
    expect(queryByRole('button', { name: 'Back' })).toBeInTheDocument();
  });

  it('offers no way to edit or submit it', async () => {
    const { findByText, getByRole, getByText, queryByRole, queryByText } =
      render(<TestComponent />);
    await findByText('Submitted on 11/10/2026');

    expect(
      getByRole('heading', { level: 6, name: 'Personal Information' }),
    ).toBeInTheDocument();
    expect(getByText('John Doe')).toBeInTheDocument();
    expect(queryByRole('button', { name: /^Edit/ })).not.toBeInTheDocument();
    expect(queryByRole('button', { name: 'Submit' })).not.toBeInTheDocument();
    expect(
      queryByText('Your form is missing information.'),
    ).not.toBeInTheDocument();
    expect(queryByText(/then select Submit to finish/)).not.toBeInTheDocument();
  });

  it('drops the Back button but still lets them read the steps', async () => {
    const { findByRole, findByText, getByRole, queryByRole } = render(
      <TestComponent>
        <NsoMpdQuestionnaire />
      </TestComponent>,
    );
    await findByText('Submitted on 11/10/2026');

    expect(queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
    userEvent.click(getByRole('button', { name: 'Questionnaire Step 4' }));

    expect(
      await findByRole('radio', { name: 'Single in hotel/dorm room' }),
    ).toBeDisabled();
  });
});
