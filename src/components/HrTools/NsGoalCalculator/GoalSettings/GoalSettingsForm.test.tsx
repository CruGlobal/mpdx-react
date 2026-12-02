import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApolloErgonoMockMap } from 'graphql-ergonomock';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import {
  GoalCalculationAge,
  GoalCalculationRole,
  MpdGoalBenefitsConstantPlanEnum,
  NewStaffQuestionnaireMaritalStatusEnum,
} from 'src/graphql/types.generated';
import theme from 'src/theme';
import {
  NsGoalCalculatorTestWrapper,
  NsGoalCalculatorTestWrapperProps,
  defaultGoalCalculation,
} from '../NsGoalCalculatorTestWrapper';
import { GoalSettingsForm } from './GoalSettingsForm';
import { GoalSettingsNavigationProvider } from './GoalSettingsNavigationContext';
import { NewStaffGoalCalculationQuery } from './NewStaffGoalCalculation.generated';

const accountListId = 'account-list-1';
const returnUrl = `/accountLists/${accountListId}/hrTools/mpdGoalAdmin?tab=scenario-goals`;

const defaultMock = {
  newStaffGoalCalculation: {
    ...defaultGoalCalculation,
    maritalStatus: NewStaffQuestionnaireMaritalStatusEnum.Married,
    spouseJoining: true,
  },
};

const seniorStaffMock = {
  newStaffGoalCalculation: {
    ...defaultGoalCalculation,
    maritalStatus: NewStaffQuestionnaireMaritalStatusEnum.Married,
    spouseJoining: false,
  },
};

const singleMock = {
  newStaffGoalCalculation: {
    ...defaultMock.newStaffGoalCalculation,
    spouseFirstName: null,
    maritalStatus: NewStaffQuestionnaireMaritalStatusEnum.Single,
  },
};

/** A scenario goal with everything the API needs before it will email the worksheet. */
const sendableScenarioMock = {
  newStaffGoalCalculation: {
    ...defaultGoalCalculation,
    // A scenario goal is fetched by its own id, so the record carries it.
    id: 'scenario-1',
    lastName: 'Doe',
    emailAddress: 'john@example.com',
    spouseEmailAddress: null,
    geographicLocation: 'Orlando',
  },
};

const mutationSpy = jest.fn();
const push = jest.fn();

const TestComponent: React.FC<
  Omit<NsGoalCalculatorTestWrapperProps, 'children'>
> = (props) => (
  <NsGoalCalculatorTestWrapper
    onCall={mutationSpy}
    goalCalculationMock={defaultMock}
    {...props}
  >
    <GoalSettingsNavigationProvider>
      <GoalSettingsForm accountListId={accountListId} />
    </GoalSettingsNavigationProvider>
  </NsGoalCalculatorTestWrapper>
);

const ScenarioTestComponent: React.FC<
  Omit<NsGoalCalculatorTestWrapperProps, 'children'>
> = (props) => (
  <NsGoalCalculatorTestWrapper
    onCall={mutationSpy}
    router={{ query: { accountListId }, push }}
    {...props}
  >
    <GoalSettingsNavigationProvider returnUrl={returnUrl}>
      <GoalSettingsForm scenarioGoalId="scenario-1" />
    </GoalSettingsNavigationProvider>
  </NsGoalCalculatorTestWrapper>
);

// Every case renders the whole 50-field form, so typing a value costs a Yup
// pass and a re-render per keystroke and the default 5s runs out on loaded CI.
jest.setTimeout(15000);

describe('GoalSettingsForm', () => {
  it('renders all six section headings', async () => {
    const { findByRole, getByRole } = render(<TestComponent />);

    expect(
      await findByRole('heading', { name: 'Personal Information' }),
    ).toBeInTheDocument();
    expect(
      getByRole('heading', { name: 'Financial Information' }),
    ).toBeInTheDocument();
    expect(
      getByRole('heading', { name: 'Healthcare Information' }),
    ).toBeInTheDocument();
    expect(
      getByRole('heading', { name: 'Ministry Information' }),
    ).toBeInTheDocument();
    expect(
      getByRole('heading', { name: 'NSO Information' }),
    ).toBeInTheDocument();
    expect(
      getByRole('heading', { name: 'Exemptions & Exceptions' }),
    ).toBeInTheDocument();
  });

  it('does not offer the scenario-only Email Worksheet action on a real goal', async () => {
    const { findByRole, queryByRole } = render(<TestComponent />);

    await findByRole('button', { name: 'Save' });
    expect(
      queryByRole('button', { name: 'Email Worksheet' }),
    ).not.toBeInTheDocument();
  });

  it('renders Cancel and Save actions', async () => {
    const { findByRole, getByRole } = render(<TestComponent />);

    expect(await findByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('labels the save button Save & Share Update once the goal has been sent', async () => {
    const { findByRole, queryByRole } = render(
      <TestComponent
        goalCalculationMock={{
          newStaffGoalCalculation: {
            ...defaultMock.newStaffGoalCalculation,
            newStaffCohortAttendee: { goalSentAt: '2026-08-10T15:40:00Z' },
          },
        }}
      />,
    );

    expect(
      await findByRole('button', { name: 'Save & Share Update' }),
    ).toBeInTheDocument();
    expect(queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('renders a single shared input for household-level fields', async () => {
    const { findByRole, getAllByRole } = render(<TestComponent />);

    await findByRole('heading', { name: 'Personal Information' });
    expect(
      getAllByRole('spinbutton', { name: 'Healthcare Dependents' }),
    ).toHaveLength(1);
    expect(getAllByRole('combobox', { name: 'Marital Status' })).toHaveLength(
      1,
    );
  });

  it('renders a per-person input for both the staff member and spouse', async () => {
    const { findByRole, getByRole } = render(<TestComponent />);

    expect(
      await findByRole('spinbutton', {
        name: 'Annual Requested Salary — John',
      }),
    ).toBeInTheDocument();
    expect(
      getByRole('spinbutton', { name: 'Annual Requested Salary — Jane' }),
    ).toBeInTheDocument();
  });

  it('hides spouse inputs when there is no spouse', async () => {
    const { findByRole, queryByRole } = render(
      <TestComponent goalCalculationMock={singleMock} />,
    );

    expect(
      await findByRole('spinbutton', {
        name: 'Annual Requested Salary — John',
      }),
    ).toBeInTheDocument();
    expect(
      queryByRole('spinbutton', { name: 'Annual Requested Salary — Jane' }),
    ).not.toBeInTheDocument();
  });

  it('shows the calculated 403(b) contribution amount for each person', async () => {
    const { findByText, getByText } = render(
      <TestComponent
        goalCalculationMock={{
          newStaffGoalCalculation: {
            ...defaultGoalCalculation,
            calculations: {
              ...defaultGoalCalculation.calculations,
              contributing403bAmount: 600,
              spouseContributing403bAmount: 390,
            },
          },
        }}
      />,
    );

    // The label lives in a visually-hidden span so screen readers announce the
    // owner; its parent <p> holds the label + the formatted amount.
    expect(
      (await findByText('403(b) Amount — John')).parentElement,
    ).toHaveTextContent('$600.00');
    expect(getByText('403(b) Amount — Jane').parentElement).toHaveTextContent(
      '$390.00',
    );
  });

  it('prefills the 403(b) contribution with the default percentage when unset', async () => {
    const { findByRole, getByRole } = render(
      <TestComponent
        goalCalculationMock={{
          newStaffGoalCalculation: {
            ...defaultMock.newStaffGoalCalculation,
            contribution403bPercentage: null,
            spouseContribution403bPercentage: null,
            calculations: {
              ...defaultGoalCalculation.calculations,
              default403bFraction: 0.07,
            },
          },
        }}
      />,
    );

    expect(
      await findByRole('spinbutton', { name: '403(b) Contribution — John' }),
    ).toHaveValue(7);
    expect(
      getByRole('spinbutton', { name: '403(b) Contribution — Jane' }),
    ).toHaveValue(7);
  });

  it('keeps a saved 403(b) contribution instead of the default', async () => {
    const { findByRole } = render(
      <TestComponent
        goalCalculationMock={{
          newStaffGoalCalculation: {
            ...defaultMock.newStaffGoalCalculation,
            contribution403bPercentage: 12,
          },
        }}
      />,
    );

    expect(
      await findByRole('spinbutton', { name: '403(b) Contribution — John' }),
    ).toHaveValue(12);
  });

  it('hides the spouse 403(b) amount when there is no spouse', async () => {
    const { findByText, queryByText } = render(
      <TestComponent goalCalculationMock={singleMock} />,
    );

    expect(await findByText('403(b) Amount — John')).toBeInTheDocument();
    expect(queryByText('403(b) Amount — Spouse')).not.toBeInTheDocument();
  });

  it('shows the spouse column when marital status is set to married, before saving', async () => {
    const { findByRole, getByRole, queryByRole } = render(
      <TestComponent goalCalculationMock={singleMock} />,
    );

    await findByRole('spinbutton', { name: 'Annual Requested Salary — John' });
    expect(
      queryByRole('spinbutton', { name: 'Annual Requested Salary — Spouse' }),
    ).not.toBeInTheDocument();

    userEvent.click(getByRole('combobox', { name: 'Marital Status' }));
    userEvent.click(await findByRole('option', { name: 'Married' }));

    expect(
      await findByRole('spinbutton', {
        name: 'Annual Requested Salary — Spouse',
      }),
    ).toBeInTheDocument();
  });

  it('hides the spouse column when marital status is changed away from married', async () => {
    const { findByRole, getByRole, queryByRole } = render(<TestComponent />);

    await findByRole('spinbutton', { name: 'Annual Requested Salary — Jane' });

    userEvent.click(getByRole('combobox', { name: 'Marital Status' }));
    userEvent.click(await findByRole('option', { name: 'Single' }));

    await waitFor(() =>
      expect(
        queryByRole('spinbutton', { name: 'Annual Requested Salary — Jane' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('shows a message when no calculation exists yet', async () => {
    const { findByText } = render(
      <TestComponent goalCalculationMock={{ newStaffGoalCalculation: null }} />,
    );

    expect(
      await findByText(
        'No new staff goal calculation exists for this account.',
      ),
    ).toBeInTheDocument();
  });

  it('shows an error message when the calculation query fails', async () => {
    const { findByRole, queryByText } = render(
      <ThemeProvider theme={theme}>
        <TestRouter>
          <GqlMockedProvider<{
            NewStaffGoalCalculation: NewStaffGoalCalculationQuery;
          }>
            mocks={
              {
                NewStaffGoalCalculation: {
                  newStaffGoalCalculation: () => {
                    throw new Error('Failed to load calculation');
                  },
                },
              } as ApolloErgonoMockMap
            }
          >
            <GoalSettingsForm accountListId={accountListId} />
          </GqlMockedProvider>
        </TestRouter>
      </ThemeProvider>,
    );

    expect(await findByRole('alert')).toHaveTextContent(
      'Failed to load calculation',
    );
    expect(
      queryByText('No new staff goal calculation exists for this account.'),
    ).not.toBeInTheDocument();
  });

  it('saves edits through the updateNewStaffGoalCalculation mutation', async () => {
    const { findByRole } = render(<TestComponent onCall={mutationSpy} />);

    const saveButton = await findByRole('button', { name: 'Save' });
    userEvent.click(saveButton);

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNewStaffGoalCalculation',
        {
          input: {
            accountListId,
            id: 'goal-calculation-1',
          },
        },
      ),
    );
  });

  it('sends edited field values through to the mutation attributes', async () => {
    const { findByRole, getByRole } = render(<TestComponent />);

    const salary = await findByRole('spinbutton', {
      name: 'Annual Requested Salary — John',
    });
    userEvent.clear(salary);
    userEvent.type(salary, '54321');

    userEvent.click(getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNewStaffGoalCalculation',
        {
          input: {
            accountListId,
            id: 'goal-calculation-1',
            attributes: { annualRequestedSalary: 54321 },
          },
        },
      ),
    );
  });

  // Before the shared provider, each consumer ran its own preview request.
  it('previews an edit exactly once with every consumer mounted', async () => {
    const { findByRole } = render(<TestComponent />);

    const salary = await findByRole('spinbutton', {
      name: 'Annual Requested Salary — John',
    });
    userEvent.clear(salary);
    userEvent.type(salary, '250000');

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'PreviewNewStaffGoalCalculation',
      ),
    );

    const previewCalls = mutationSpy.mock.calls.filter(
      ([{ operation }]) =>
        operation.operationName === 'PreviewNewStaffGoalCalculation',
    );
    expect(previewCalls).toHaveLength(1);
  });

  it('shows the salary over-cap warning', async () => {
    const { findByText, findByRole } = render(
      <TestComponent
        goalCalculationMock={{
          newStaffGoalCalculation: {
            ...defaultMock.newStaffGoalCalculation,
            calculations: {
              ...defaultGoalCalculation.calculations,
              salaryOverCap: true,
            },
          },
        }}
      />,
    );

    await findByRole('button', { name: 'Save' });
    expect(
      await findByText('Total salary is over the standard cap'),
    ).toBeInTheDocument();
  });

  it('shows the debt over-cap warning', async () => {
    const { findByText, findByRole } = render(
      <TestComponent
        goalCalculationMock={{
          newStaffGoalCalculation: {
            ...defaultMock.newStaffGoalCalculation,
            calculations: {
              ...defaultGoalCalculation.calculations,
              debtOverCap: true,
            },
          },
        }}
      />,
    );

    await findByRole('button', { name: 'Save' });
    expect(
      await findByText('Annual debt is over the standard cap'),
    ).toBeInTheDocument();
  });

  it('clears spouse attributes when marital status changes from married to single', async () => {
    const { findByRole, getByRole } = render(<TestComponent />);

    userEvent.click(await findByRole('combobox', { name: 'Marital Status' }));
    userEvent.click(getByRole('option', { name: 'Single' }));
    userEvent.click(getByRole('button', { name: 'Save' }));

    // Every spouse attribute is sent as null so the save doesn't persist stale
    // spouse data for someone who is no longer married.
    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNewStaffGoalCalculation',
        {
          input: {
            accountListId,
            id: 'goal-calculation-1',
            attributes: {
              maritalStatus: NewStaffQuestionnaireMaritalStatusEnum.Single,
              spouseJoining: null,
              spouseAge: null,
              spouseTenure: null,
              spouseRequestedAnnualSalary: null,
              spouseContribution403bPercentage: null,
              spouseMhaAmount: null,
              spouseHealthcareExempt: null,
              spouseSecaExempt: null,
            },
          },
        },
      ),
    );
  });

  it('shows a spinner on the save button while submitting', async () => {
    const { findByRole } = render(<TestComponent onCall={jest.fn()} />);

    const saveButton = await findByRole('button', { name: 'Save' });
    userEvent.click(saveButton);

    // Asserted synchronously: the save resolves on the next microtask, so an
    // awaited query would miss the in-flight state entirely.
    expect(within(saveButton).getByRole('progressbar')).toBeInTheDocument();
    expect(saveButton).toBeDisabled();
  });

  it('blocks submit and flags the field for an invalid value', async () => {
    const { findByRole } = render(<TestComponent />);

    const contribution = await findByRole('spinbutton', {
      name: '403(b) Contribution — John',
    });
    userEvent.clear(contribution);
    userEvent.type(contribution, '9999');
    userEvent.tab();

    await waitFor(() => expect(contribution).toBeInvalid());
    expect(mutationSpy).not.toHaveGraphqlOperation(
      'UpdateNewStaffGoalCalculation',
    );
  });

  // Save looks ordinary and stays clickable, so nothing should accuse
  // the admin of missing values before they have asked to save.
  it('holds the missing-value summary back until Save is clicked', async () => {
    const { findByRole, getByRole, queryByRole } = render(<TestComponent />);

    const contribution = await findByRole('spinbutton', {
      name: '403(b) Contribution — John',
    });
    userEvent.clear(contribution);
    userEvent.type(contribution, '9999');
    userEvent.tab();

    // The field itself is flagged, so validation has run and Formik is holding
    // an error — the summary is simply not showing it yet.
    await waitFor(() => expect(contribution).toBeInvalid());
    expect(queryByRole('status')).not.toBeInTheDocument();

    userEvent.click(getByRole('button', { name: 'Save' }));

    expect(await findByRole('status')).toBeInTheDocument();
  });

  // The required fields sit far up a long form, so the summary beside the
  // actions has to say what is missing rather than relying on them turning red
  // off-screen.
  it('names and flags the missing required fields once Save is clicked', async () => {
    const { findByRole, getByRole } = render(
      <TestComponent
        goalCalculationMock={{
          newStaffGoalCalculation: {
            ...defaultMock.newStaffGoalCalculation,
            // Age still blocks the save; the null benefits plan does not,
            // because it defaults to Select.
            age: null,
            benefitsPlan: null,
          },
        }}
      />,
    );

    const saveButton = await findByRole('button', { name: 'Save' });
    expect(getByRole('combobox', { name: 'Benefits Selection' })).toBeValid();

    userEvent.click(saveButton);

    // Count-agnostic: pins that the heading renders and interpolates, without
    // asserting translated copy.
    const summary = await findByRole('status');
    expect(summary).toHaveTextContent(/\d+ field still needs a value/);
    expect(summary).toHaveTextContent('Age is required');
    // The unset benefits plan defaulted to Select, so it is not missing.
    expect(summary).not.toHaveTextContent('Benefits Plan is required');
    // Deduplicated, so a married household does not list the same rule twice.
    expect(summary).not.toHaveTextContent('Age is requiredAge is required');
    expect(getByRole('combobox', { name: 'Benefits Selection' })).toBeValid();
    expect(mutationSpy).not.toHaveGraphqlOperation(
      'UpdateNewStaffGoalCalculation',
    );
  });

  // Plain and clickable however incomplete the form is: clicking it is how an
  // admin finds out which required fields are still missing.
  it('leaves Save plain and clickable when it blocks the submit', async () => {
    const { findByRole } = render(
      <TestComponent
        goalCalculationMock={{
          newStaffGoalCalculation: {
            ...defaultMock.newStaffGoalCalculation,
            age: null,
          },
        }}
      />,
    );

    const saveButton = await findByRole('button', { name: 'Save' });
    expect(saveButton).toHaveClass('MuiButton-containedPrimary');

    userEvent.click(saveButton);

    await findByRole('status');
    expect(saveButton).toBeEnabled();
    expect(saveButton).toHaveClass('MuiButton-containedPrimary');
  });

  it('discards edits once Cancel is confirmed', async () => {
    const { findByRole, getByRole } = render(<TestComponent />);

    const salary = await findByRole('spinbutton', {
      name: 'Annual Requested Salary — John',
    });
    userEvent.clear(salary);
    userEvent.type(salary, '12345');
    await waitFor(() => expect(salary).toHaveValue(12345));

    userEvent.click(getByRole('button', { name: 'Cancel' }));

    expect(
      await findByRole('heading', { name: 'Unsaved Changes' }),
    ).toBeInTheDocument();
    userEvent.click(getByRole('button', { name: 'Discard Changes' }));

    await waitFor(() => expect(salary).not.toHaveValue(12345));
  });

  it('keeps the edits when Keep Editing is chosen instead', async () => {
    const { findByRole, getByRole, queryByRole } = render(<TestComponent />);

    const salary = await findByRole('spinbutton', {
      name: 'Annual Requested Salary — John',
    });
    userEvent.clear(salary);
    userEvent.type(salary, '12345');
    await waitFor(() => expect(salary).toHaveValue(12345));

    userEvent.click(getByRole('button', { name: 'Cancel' }));
    userEvent.click(await findByRole('button', { name: 'Keep Editing' }));

    await waitFor(() =>
      expect(
        queryByRole('heading', { name: 'Unsaved Changes' }),
      ).not.toBeInTheDocument(),
    );
    expect(salary).toHaveValue(12345);
  });

  // Cancelling an untouched form has nothing to confirm.
  it('leaves straight away when there is nothing to discard', async () => {
    const { findByRole, queryByRole } = render(<TestComponent />);

    userEvent.click(await findByRole('button', { name: 'Cancel' }));

    await waitFor(() =>
      expect(
        queryByRole('heading', { name: 'Unsaved Changes' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('renders a loading skeleton before the calculation resolves', async () => {
    const { container, findByRole, queryByRole } = render(<TestComponent />);

    // While loading: the skeleton shows and the form is not yet rendered.
    expect(container.querySelector('.MuiSkeleton-root')).toBeInTheDocument();
    expect(queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();

    // Once the query resolves, the form replaces the skeleton.
    expect(await findByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  describe('status chip', () => {
    // A married calculation with every required field filled in.
    const completeMock = {
      newStaffGoalCalculation: {
        ...defaultGoalCalculation,
        maritalStatus: NewStaffQuestionnaireMaritalStatusEnum.Married,
        spouseJoining: true,
        age: GoalCalculationAge.ThirtyToThirtyFour,
        spouseAge: GoalCalculationAge.OverForty,
        tenure: 5,
        spouseTenure: 3,
        assignmentType: GoalCalculationRole.Field,
        benefitsPlan: MpdGoalBenefitsConstantPlanEnum.Base,
      },
    };

    it('shows a Complete chip when the required fields are filled', async () => {
      const { findByText, queryByText } = render(
        <TestComponent goalCalculationMock={completeMock} />,
      );

      expect(await findByText('Calculation Complete')).toBeInTheDocument();
      expect(queryByText('Calculation Incomplete')).not.toBeInTheDocument();
    });

    it('shows an Incomplete chip when a required field is missing', async () => {
      const { findByText, queryByText } = render(
        <TestComponent
          goalCalculationMock={{
            newStaffGoalCalculation: {
              ...completeMock.newStaffGoalCalculation,
              age: null,
            },
          }}
        />,
      );

      expect(await findByText('Calculation Incomplete')).toBeInTheDocument();
      expect(queryByText('Calculation Complete')).not.toBeInTheDocument();
    });

    it('keeps the Complete chip when the benefits plan is unset', async () => {
      // A null plan defaults to Select, so it can never block completion.
      const { findByText, queryByText } = render(
        <TestComponent
          goalCalculationMock={{
            newStaffGoalCalculation: {
              ...completeMock.newStaffGoalCalculation,
              benefitsPlan: null,
            },
          }}
        />,
      );

      expect(await findByText('Calculation Complete')).toBeInTheDocument();
      expect(queryByText('Calculation Incomplete')).not.toBeInTheDocument();
    });

    it('shows an Incomplete chip when the spouse required fields are missing', async () => {
      const { findByText, queryByText } = render(
        <TestComponent
          goalCalculationMock={{
            newStaffGoalCalculation: {
              ...completeMock.newStaffGoalCalculation,
              spouseAge: null,
            },
          }}
        />,
      );

      expect(await findByText('Calculation Incomplete')).toBeInTheDocument();
      expect(queryByText('Calculation Complete')).not.toBeInTheDocument();
    });

    it('flips to Complete when the last required field is filled', async () => {
      const { findByText, findByRole } = render(
        <TestComponent
          goalCalculationMock={{
            newStaffGoalCalculation: {
              ...completeMock.newStaffGoalCalculation,
              tenure: null,
            },
          }}
        />,
      );

      expect(await findByText('Calculation Incomplete')).toBeInTheDocument();

      const tenure = await findByRole('spinbutton', {
        name: 'Full Time Years on Staff — John',
      });
      userEvent.type(tenure, '4');

      expect(await findByText('Calculation Complete')).toBeInTheDocument();
    });
  });

  describe('Senior Staff Only fields', () => {
    it('shows the senior-staff-only fields when the spouse is senior staff', async () => {
      const { findByRole, getByRole } = render(
        <TestComponent goalCalculationMock={seniorStaffMock} />,
      );

      expect(
        await findByRole('spinbutton', { name: 'MHA Amount' }),
      ).toBeInTheDocument();
      expect(
        getByRole('spinbutton', { name: 'Staff Conference Transfer' }),
      ).toBeInTheDocument();
      expect(
        getByRole('spinbutton', { name: 'Account Transfers' }),
      ).toBeInTheDocument();
      expect(
        getByRole('spinbutton', { name: 'Advocacy — John' }),
      ).toBeInTheDocument();
    });

    it('saves the household staff conference and account transfer amounts', async () => {
      const { findByRole, getByRole } = render(
        <TestComponent goalCalculationMock={seniorStaffMock} />,
      );

      const conference = await findByRole('spinbutton', {
        name: 'Staff Conference Transfer',
      });
      userEvent.clear(conference);
      userEvent.type(conference, '150');
      const transfers = getByRole('spinbutton', { name: 'Account Transfers' });
      userEvent.clear(transfers);
      userEvent.type(transfers, '75');
      userEvent.click(getByRole('button', { name: 'Save' }));

      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation(
          'UpdateNewStaffGoalCalculation',
          {
            input: {
              accountListId,
              id: 'goal-calculation-1',
              attributes: {
                staffConferenceTransfer: 150,
                accountTransfers: 75,
              },
            },
          },
        ),
      );
    });

    it('hides the senior-staff-only fields when there is no spouse', async () => {
      const { findByRole, queryByRole } = render(
        <TestComponent goalCalculationMock={singleMock} />,
      );

      await findByRole('spinbutton', {
        name: 'Annual Requested Salary — John',
      });
      expect(
        queryByRole('spinbutton', { name: 'MHA Amount' }),
      ).not.toBeInTheDocument();
      expect(
        queryByRole('spinbutton', { name: /Staff Conference Transfer/ }),
      ).not.toBeInTheDocument();
    });

    it('hides the senior-staff-only fields when the spouse is joining staff', async () => {
      const { findByRole, getByRole, queryByRole } = render(<TestComponent />);

      userEvent.click(
        await findByRole('combobox', { name: 'Staff Status — Jane' }),
      );
      userEvent.click(getByRole('option', { name: 'Joining Staff' }));

      await waitFor(() =>
        expect(
          queryByRole('spinbutton', { name: 'MHA Amount' }),
        ).not.toBeInTheDocument(),
      );
      expect(
        queryByRole('spinbutton', { name: /Staff Conference Transfer/ }),
      ).not.toBeInTheDocument();
    });

    it('clears the senior-staff-only fields on save when the spouse is joining staff', async () => {
      const { findByRole, getByRole } = render(<TestComponent />);

      // Switch the senior spouse to joining staff, which hides — and clears on
      // save — the senior-staff-only fields.
      userEvent.click(
        await findByRole('combobox', { name: 'Staff Status — Jane' }),
      );
      userEvent.click(getByRole('option', { name: 'Joining Staff' }));
      userEvent.click(getByRole('button', { name: 'Save' }));

      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation(
          'UpdateNewStaffGoalCalculation',
          {
            input: {
              accountListId,
              id: 'goal-calculation-1',
              attributes: {
                spouseMhaAmount: null,
                staffConferenceTransfer: null,
                accountTransfers: null,
                advocacyTransfers: null,
              },
            },
          },
        ),
      );
    });
  });

  it('does not send identity fields in real (account-list) mode', async () => {
    const { findByRole } = render(<TestComponent />);

    const saveButton = await findByRole('button', { name: 'Save' });
    userEvent.click(saveButton);

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNewStaffGoalCalculation',
      ),
    );
    const realOp = mutationSpy.mock.calls
      .map(([{ operation }]) => operation)
      .find((op) => op.operationName === 'UpdateNewStaffGoalCalculation');
    expect(realOp?.variables.input.attributes).not.toHaveProperty('firstName');
  });

  describe('scenario mode', () => {
    it('renders the editable Contact Info section and hides the person cards', async () => {
      const { findByRole } = render(<ScenarioTestComponent />);

      expect(
        await findByRole('heading', { name: 'Contact Info' }),
      ).toBeInTheDocument();
      expect(await findByRole('textbox', { name: 'First Name' })).toHaveValue(
        'John',
      );
    });

    it('updates other sections’ labels as the name is edited, before saving', async () => {
      const { findByRole } = render(<ScenarioTestComponent />);

      const firstName = await findByRole('textbox', { name: 'First Name' });
      userEvent.clear(firstName);
      userEvent.type(firstName, 'Johnny');

      expect(
        await findByRole('spinbutton', {
          name: 'Annual Requested Salary — Johnny',
        }),
      ).toBeInTheDocument();
    });

    it('shows the Scenario Only tag', async () => {
      const { findByText } = render(<ScenarioTestComponent />);
      expect(await findByText('Scenario Only')).toBeInTheDocument();
    });

    it('saves identity edits through updateNewStaffGoalCalculation by id', async () => {
      const { findByRole, getByRole } = render(<ScenarioTestComponent />);

      const firstName = await findByRole('textbox', { name: 'First Name' });
      userEvent.clear(firstName);
      userEvent.type(firstName, 'Johnny');

      const saveButton = getByRole('button', { name: 'Save' });
      userEvent.click(saveButton);

      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation(
          'UpdateNewStaffGoalCalculation',
          {
            input: {
              id: 'scenario-1',
              attributes: { firstName: 'Johnny' },
            },
          },
        ),
      );
    });

    it('emails the worksheet for the scenario goal being viewed', async () => {
      const { findByRole, findByText, getByRole } = render(
        <ScenarioTestComponent goalCalculationMock={sendableScenarioMock} />,
      );

      userEvent.click(await findByRole('button', { name: 'Email Worksheet' }));

      expect(
        await findByText(
          'Email the support goals worksheet for John Doe to this address. This cannot be undone.',
        ),
      ).toBeInTheDocument();
      userEvent.type(
        getByRole('textbox', { name: 'Email address' }),
        'john@example.com',
      );

      userEvent.click(getByRole('button', { name: 'Send Worksheet' }));

      expect(
        await findByText('Support goals worksheet sent to john@example.com.'),
      ).toBeInTheDocument();
      expect(mutationSpy).toHaveGraphqlOperation('SendNewStaffScenarioGoal', {
        id: 'scenario-1',
        emailAddress: 'john@example.com',
      });
    });

    it('will not email a worksheet that does not match the unsaved edits', async () => {
      const { findByRole, findByText, getByRole } = render(
        <ScenarioTestComponent goalCalculationMock={sendableScenarioMock} />,
      );

      const firstName = await findByRole('textbox', { name: 'First Name' });
      userEvent.clear(firstName);
      userEvent.type(firstName, 'Johnny');

      const emailButton = getByRole('button', { name: 'Email Worksheet' });
      await waitFor(() => expect(emailButton).toBeDisabled());

      userEvent.hover(emailButton.parentElement as HTMLElement);
      expect(
        await findByText('Save your changes before emailing the worksheet.'),
      ).toBeInTheDocument();
    });

    it('returns to the scenario goals table once the save succeeds', async () => {
      const { findByRole, getByRole } = render(<ScenarioTestComponent />);

      const firstName = await findByRole('textbox', { name: 'First Name' });
      userEvent.clear(firstName);
      userEvent.type(firstName, 'Johnny');

      const saveButton = getByRole('button', { name: 'Save' });
      userEvent.click(saveButton);

      await waitFor(() => expect(push).toHaveBeenCalledWith(returnUrl));
    });
  });
});
