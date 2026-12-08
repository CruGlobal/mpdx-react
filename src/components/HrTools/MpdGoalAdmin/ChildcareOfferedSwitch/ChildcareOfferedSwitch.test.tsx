import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { act, render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { GetUserQuery } from 'src/components/User/GetUser.generated';
import theme from 'src/theme';
import { MpdGoalAdminProvider } from '../MpdGoalAdminContext';
import {
  NewStaffCohortAttendeesQuery,
  NewStaffCohortsQuery,
} from '../NewStaffCohorts.generated';
import {
  attendeesMock,
  cohortsMock,
  coordinatorUserMock,
  goalsAdminUserMock,
} from '../mpdGoalAdminMocks';
import { ChildcareOfferedSwitch } from './ChildcareOfferedSwitch';
import { SetNewStaffCohortChildcareOfferedMutation } from './SetNewStaffCohortChildcareOffered.generated';

const mutationSpy = jest.fn();

const mockEnqueue = jest.fn();
jest.mock('notistack', () => ({
  ...jest.requireActual('notistack'),
  useSnackbar: () => ({ enqueueSnackbar: mockEnqueue }),
}));

interface TestComponentProps {
  isGoalsAdmin?: boolean;
  /** Starts the selected training with childcare offered. */
  startOffered?: boolean;
  /** Makes the save fail. */
  failSave?: boolean;
  /** Loads no trainings at all. */
  noCohorts?: boolean;
}

const cohorts = (
  startOffered: boolean,
  noCohorts: boolean,
): NewStaffCohortsQuery => ({
  newStaffCohorts: {
    ...cohortsMock.newStaffCohorts,
    nodes: noCohorts
      ? []
      : cohortsMock.newStaffCohorts.nodes.map((node, index) =>
          index === 0 ? { ...node, childcareOffered: startOffered } : node,
        ),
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
      <GqlMockedProvider<{
        GetUser: GetUserQuery;
        NewStaffCohorts: NewStaffCohortsQuery;
        NewStaffCohortAttendees: NewStaffCohortAttendeesQuery;
        SetNewStaffCohortChildcareOffered: SetNewStaffCohortChildcareOfferedMutation;
      }>
        mocks={{
          GetUser: isGoalsAdmin ? goalsAdminUserMock : coordinatorUserMock,
          NewStaffCohorts: cohorts(startOffered, noCohorts),
          NewStaffCohortAttendees: attendeesMock(),
          // Normalizes over the selected cohort, so the switch flips without a refetch.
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
            <ChildcareOfferedSwitch />
          </MpdGoalAdminProvider>
        </TestRouter>
      </GqlMockedProvider>
    </SnackbarProvider>
  </ThemeProvider>
);

describe('ChildcareOfferedSwitch', () => {
  beforeEach(() => {
    mockEnqueue.mockClear();
    mutationSpy.mockClear();
  });

  it('turns childcare on for the selected training', async () => {
    const { findByRole, findByText } = render(<TestComponent />);

    const toggle = await findByRole('switch', {
      name: 'Childcare: Not Offered',
    });
    expect(toggle).not.toBeChecked();
    expect(await findByText('Not Offered')).toBeInTheDocument();

    userEvent.click(toggle);

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'SetNewStaffCohortChildcareOffered',
        { input: { id: 'fall-nso-2026', offered: true } },
      ),
    );
    await waitFor(() => expect(toggle).toBeChecked());
    expect(toggle).toHaveAccessibleName('Childcare: Offered');
    expect(await findByText('Offered')).toBeInTheDocument();
    expect(mockEnqueue).toHaveBeenCalledWith(
      'Childcare is now offered for Fall NSO 2026.',
      { variant: 'success' },
    );
  });

  it('turns childcare off for a training that offers it', async () => {
    const { findByRole } = render(<TestComponent startOffered />);

    const toggle = await findByRole('switch', { name: 'Childcare: Offered' });
    expect(toggle).toBeChecked();
    userEvent.click(toggle);

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'SetNewStaffCohortChildcareOffered',
        { input: { id: 'fall-nso-2026', offered: false } },
      ),
    );
    await waitFor(() => expect(toggle).not.toBeChecked());
    expect(toggle).toHaveAccessibleName('Childcare: Not Offered');
    expect(mockEnqueue).toHaveBeenCalledWith(
      'Childcare is no longer offered for Fall NSO 2026.',
      { variant: 'success' },
    );
  });

  it('refetches the attendees after a save, so MPD Goals update', async () => {
    const { findByRole } = render(<TestComponent />);
    const attendeeCalls = () =>
      mutationSpy.mock.calls.filter(
        ([{ operation }]) =>
          operation.operationName === 'NewStaffCohortAttendees',
      ).length;

    const toggle = await findByRole('switch', {
      name: 'Childcare: Not Offered',
    });
    await waitFor(() => expect(attendeeCalls()).toBe(1));

    userEvent.click(toggle);

    await waitFor(() => expect(attendeeCalls()).toBe(2));
  });

  it('keeps the saved value and shows no success toast when the save fails', async () => {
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
    await waitFor(() => expect(toggle).toBeEnabled());
    // Let the rejected save settle before checking nothing was announced
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

    expect(toggle).not.toBeChecked();
    expect(mockEnqueue).not.toHaveBeenCalledWith(
      expect.stringContaining('Childcare is'),
      expect.anything(),
    );
  });

  it('shows coordinators Offered without a switch', async () => {
    const { findByText, queryByRole } = render(
      <TestComponent isGoalsAdmin={false} startOffered />,
    );

    expect(await findByText('Offered')).toBeInTheDocument();
    expect(queryByRole('switch')).not.toBeInTheDocument();
  });

  it('shows coordinators Not Offered without a switch', async () => {
    const { findByText, queryByRole } = render(
      <TestComponent isGoalsAdmin={false} />,
    );

    expect(await findByText('Not Offered')).toBeInTheDocument();
    expect(queryByRole('switch')).not.toBeInTheDocument();
  });

  it.each([
    ['an admin', true],
    ['a coordinator', false],
  ])('shows %s a dash with no training', async (_, isGoalsAdmin) => {
    const { findByText, queryByRole } = render(
      <TestComponent isGoalsAdmin={isGoalsAdmin} noCohorts />,
    );

    expect(await findByText('—')).toBeInTheDocument();
    expect(queryByRole('switch')).not.toBeInTheDocument();
  });
});
