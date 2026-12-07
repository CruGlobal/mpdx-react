import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { act, render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { CohortBar } from 'src/components/HrTools/MpdGoalAdmin/CohortBar/CohortBar';
import { MpdGoalAdminProvider } from 'src/components/HrTools/MpdGoalAdmin/MpdGoalAdminContext';
import {
  attendeesMock,
  cohortsMock,
  coordinatorUserMock,
  goalsAdminUserMock,
} from 'src/components/HrTools/MpdGoalAdmin/mpdGoalAdminMocks';
import theme from 'src/theme';

const mutationSpy = jest.fn();

const mockEnqueue = jest.fn();
jest.mock('notistack', () => ({
  ...jest.requireActual('notistack'),
  useSnackbar: () => ({ enqueueSnackbar: mockEnqueue }),
}));

interface TestComponentProps {
  isGoalsAdmin?: boolean;
  /** Starts the selected training (Fall NSO 2026) with childcare offered. */
  startOffered?: boolean;
  /** Makes the save fail. */
  failSave?: boolean;
  /** Loads no trainings at all. */
  noCohorts?: boolean;
}

const cohorts = (startOffered: boolean, noCohorts: boolean) => ({
  newStaffCohorts: {
    ...cohortsMock.newStaffCohorts,
    nodes: noCohorts
      ? []
      : cohortsMock.newStaffCohorts.nodes.map((node, index) => ({
          ...node,
          childcareOffered: index === 0 ? startOffered : false,
        })),
  },
});

const TestComponent: React.FC<TestComponentProps> = ({
  isGoalsAdmin = true,
  startOffered = false,
  failSave = false,
  noCohorts = false,
}) => (
  <ThemeProvider theme={theme}>
    <SnackbarProvider>
      <GqlMockedProvider
        mocks={{
          GetUser: isGoalsAdmin ? goalsAdminUserMock : coordinatorUserMock,
          NewStaffCohorts: cohorts(startOffered, noCohorts),
          NewStaffCohortAttendees: attendeesMock(),
          SetNewStaffCohortChildcareOffered: {
            setNewStaffCohortChildcareOffered: failSave
              ? ((() => {
                  throw new Error('Save failed');
                }) as never)
              : {
                  newStaffCohort: {
                    id: 'fall-nso-2026',
                    childcareOffered: !startOffered,
                  },
                },
          },
        }}
        onCall={mutationSpy}
      >
        <TestRouter>
          <MpdGoalAdminProvider>
            <CohortBar />
          </MpdGoalAdminProvider>
        </TestRouter>
      </GqlMockedProvider>
    </SnackbarProvider>
  </ThemeProvider>
);

const isBefore = (first: Element, second: Element): boolean =>
  Boolean(
    first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING,
  );

describe('MPDX-10455 Admin Table: Childcare switch', () => {
  beforeEach(() => {
    mockEnqueue.mockClear();
    mutationSpy.mockClear();
  });

  it('AC1: shows a Childcare switch after Questionnaire Deadline, off and labeled Not Offered', async () => {
    const { findByRole, getByText } = render(<TestComponent />);

    const toggle = await findByRole('switch', {
      name: 'Childcare: Not Offered',
    });
    expect(toggle).not.toBeChecked();
    expect(getByText('Not Offered')).toBeInTheDocument();
    expect(
      isBefore(getByText('Questionnaire Deadline'), getByText('Childcare')),
    ).toBe(true);
  });

  it('AC1: shows Offered for a training that offers childcare', async () => {
    const { findByRole, getByText } = render(<TestComponent startOffered />);

    const toggle = await findByRole('switch', { name: 'Childcare: Offered' });
    expect(toggle).toBeChecked();
    expect(getByText('Offered')).toBeInTheDocument();
  });

  it('AC2: turning it on saves and confirms', async () => {
    const { findByRole } = render(<TestComponent />);

    const toggle = await findByRole('switch', {
      name: 'Childcare: Not Offered',
    });
    userEvent.click(toggle);

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'SetNewStaffCohortChildcareOffered',
        { input: { id: 'fall-nso-2026', offered: true } },
      ),
    );
    await waitFor(() => expect(toggle).toBeChecked());
    expect(
      await findByRole('switch', { name: 'Childcare: Offered' }),
    ).toBeInTheDocument();
    expect(mockEnqueue).toHaveBeenCalledWith(
      'Childcare is now offered for Fall NSO 2026.',
      { variant: 'success' },
    );
  });

  it('AC2: turning it off saves and confirms', async () => {
    const { findByRole } = render(<TestComponent startOffered />);

    const toggle = await findByRole('switch', { name: 'Childcare: Offered' });
    userEvent.click(toggle);

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'SetNewStaffCohortChildcareOffered',
        { input: { id: 'fall-nso-2026', offered: false } },
      ),
    );
    await waitFor(() => expect(toggle).not.toBeChecked());
    expect(mockEnqueue).toHaveBeenCalledWith(
      'Childcare is no longer offered for Fall NSO 2026.',
      { variant: 'success' },
    );
  });

  it('AC3: keeps the saved value and shows no success message when the save fails', async () => {
    const { findByRole } = render(<TestComponent failSave />);

    const toggle = await findByRole('switch', {
      name: 'Childcare: Not Offered',
    });
    userEvent.click(toggle);

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'SetNewStaffCohortChildcareOffered',
      ),
    );
    // Let the failed request settle before checking nothing was confirmed.
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    await waitFor(() => expect(toggle).toBeEnabled());
    expect(toggle).not.toBeChecked();
    expect(mockEnqueue).not.toHaveBeenCalledWith(
      expect.stringContaining('Childcare is'),
      expect.anything(),
    );
  });

  it('AC4: shows coordinators the text without a switch', async () => {
    const { findByText, queryByRole } = render(
      <TestComponent isGoalsAdmin={false} startOffered />,
    );

    expect(await findByText('Offered')).toBeInTheDocument();
    expect(queryByRole('switch')).not.toBeInTheDocument();
  });

  it('AC4: shows coordinators Not Offered when it is off', async () => {
    const { findByText, queryByRole } = render(
      <TestComponent isGoalsAdmin={false} />,
    );

    expect(await findByText('Not Offered')).toBeInTheDocument();
    expect(queryByRole('switch')).not.toBeInTheDocument();
  });

  it('AC4: shows a dash with no training loaded', async () => {
    const { findByText } = render(
      <TestComponent isGoalsAdmin={false} noCohorts />,
    );

    const label = await findByText('Childcare');
    const childcareStat = within(label.parentElement!);
    await waitFor(() =>
      expect(childcareStat.getByText('—')).toBeInTheDocument(),
    );
    expect(childcareStat.queryByText('Offered')).not.toBeInTheDocument();
    expect(childcareStat.queryByText('Not Offered')).not.toBeInTheDocument();
  });
});
