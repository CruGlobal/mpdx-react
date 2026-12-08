import React from 'react';
import { render } from '__tests__/util/testingLibraryReactMock';
import { NsoMpdQuestionnaireTestWrapper } from '../NsoMpdQuestionnaireTestWrapper';
import { Settings } from './Settings';

const TestComponent: React.FC = () => (
  <NsoMpdQuestionnaireTestWrapper
    newStaffQuestionnaire={{ deadline: '2027-01-20T22:00:00Z' }}
  >
    <Settings />
  </NsoMpdQuestionnaireTestWrapper>
);

describe('Settings', () => {
  it('opens with Before You Start and the due date', async () => {
    const { findByText, getByRole } = render(<TestComponent />);

    expect(
      getByRole('heading', { name: 'Before You Start' }),
    ).toBeInTheDocument();
    expect(await findByText('Complete this form by')).toBeInTheDocument();
  });

  it('renders the informational title and description', () => {
    const { getByText } = render(<TestComponent />);

    expect(
      getByText('Please read all information before answering.'),
    ).toBeInTheDocument();
    expect(
      getByText(/One of the most common causes of errors in MPD goals/),
    ).toBeInTheDocument();
  });

  it('renders as an info alert (guidance, not a warning)', () => {
    const { getByRole } = render(<TestComponent />);

    expect(getByRole('alert')).toHaveClass('MuiAlert-standardInfo');
  });
});
