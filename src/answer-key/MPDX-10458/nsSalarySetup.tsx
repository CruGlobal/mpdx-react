import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DocumentNode, GraphQLError, print } from 'graphql';
import { ApolloErgonoMockMap } from 'graphql-ergonomock/dist/apollo/MockLink';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import {
  SalaryRequestFormType,
  SalaryRequestPayOption,
  SalaryRequestStatusEnum,
  UsStaffGroupEnum,
  UserTypeEnum,
} from 'src/graphql/types.generated';
import theme from 'src/theme';

// The pages the spec puts the form at. They don't exist until the build, so they're loaded by path
// at render time: the answer keys typecheck today and fail only because the pages are missing.
export const landingPagePath =
  'pages/accountLists/[accountListId]/hrTools/nsSalaryCalculator/index.page';
export const requestPagePath =
  'pages/accountLists/[accountListId]/hrTools/nsSalaryCalculator/[calculationId]/index.page';

type PageModule = { default: React.ComponentType };

const loadPage = (path: string): React.ComponentType =>
  jest.requireActual<PageModule>(path).default;

// One joining person's lines 1-15, as the API computes them from the sent New Staff goal
export interface GoalLines {
  annualBase: number;
  multiplierIncrement: number;
  additionalSalary: number;
  baseSubtotal: number;
  geographicMultiplier: number;
  geographicAdjustment: number;
  tenureAdjustment: number;
  capSubtotal: number;
  secaFraction: number;
  capSeca: number;
  capWithSeca: number;
  capPercentage403b: number;
  maximumAllowableSalary: number;
  salary: number;
  seca: number;
  salaryWithSeca: number;
  percentage403b: number;
  grossSalary: number;
  salaryCap: number;
}

// The API's paper-form example (new_staff_salary_calculator_spec.rb): Philadelphia, PA, SECA 22%,
// 403(b) 7%. Line 11 is 42,776; line 10 rounds to 69,348; line 15 rounds to 56,115.
export const averyLines: GoalLines = {
  annualBase: 29500,
  multiplierIncrement: 0.4,
  additionalSalary: 11800,
  baseSubtotal: 41300,
  geographicMultiplier: 0.28,
  geographicAdjustment: 11564,
  tenureAdjustment: 0,
  capSubtotal: 52864,
  secaFraction: 0.22,
  capSeca: 11630.08,
  capWithSeca: 64494.08,
  capPercentage403b: 0.07,
  maximumAllowableSalary: 69348.47,
  salary: 42776,
  seca: 9410.72,
  salaryWithSeca: 52186.72,
  percentage403b: 0.07,
  grossSalary: 56114.75,
  salaryCap: 56114.75,
};

// A joining spouse whose own 403(b) rate (10%) differs from the standard rate (7%)
export const jordanLines: GoalLines = {
  annualBase: 29500,
  multiplierIncrement: 0,
  additionalSalary: 0,
  baseSubtotal: 29500,
  geographicMultiplier: 0.28,
  geographicAdjustment: 8260,
  tenureAdjustment: 0,
  capSubtotal: 37760,
  secaFraction: 0.22,
  capSeca: 8307.2,
  capWithSeca: 46067.2,
  capPercentage403b: 0.07,
  maximumAllowableSalary: 49534.62,
  salary: 30000,
  seca: 6600,
  salaryWithSeca: 36600,
  percentage403b: 0.1,
  grossSalary: 40666.67,
  salaryCap: 40666.67,
};

/** A: single. B: married, both joining. C: married, the spouse is senior staff and not joining. */
export type Household = 'A' | 'B' | 'C';

export interface RequestState {
  id: string;
  requestType: SalaryRequestFormType;
  status: SalaryRequestStatusEnum;
  effectiveDate: string | null;
  location: string | null;
  previouslyHired: boolean | null;
  payOption: SalaryRequestPayOption | null;
  partialSalary: number | null;
  spousePartialSalary: number | null;
  phoneNumber: string | null;
  emailAddress: string | null;
  submittedAt: string | null;
  updatedAt: string;
}

export interface FakeServerOptions {
  household?: Household;
  userType?: UserTypeEnum;
  usStaffGroup?: UsStaffGroupEnum;
  staffAccountId?: string | null;
  goalSent?: boolean;
  /** Whether the user has confirmed their staff group in MPDX */
  groupConfirmed?: boolean;
  /** The request already saved; null for none */
  request?: Partial<RequestState> | null;
  /** The message the API refuses Start with, if any */
  createRefusal?: string;
  submitFails?: boolean;
  /** Overrides Avery's line 11 (e.g. a value with cents) */
  averySalary?: number;
  /** The page opens the saved request read-only */
  viewMode?: boolean;
}

export const payrollDates = [
  { startDate: '2027-01-01', regularProcessDate: '2027-01-15' },
  { startDate: '2027-01-16', regularProcessDate: '2027-01-29' },
];

const newRequest = (options: FakeServerOptions): RequestState => ({
  id: 'ns-request-1',
  requestType: SalaryRequestFormType.NewStaff,
  status: SalaryRequestStatusEnum.InProgress,
  effectiveDate: null,
  location: 'Philadelphia, PA',
  previouslyHired: null,
  payOption: null,
  partialSalary: null,
  spousePartialSalary: null,
  phoneNumber: '555-0101',
  emailAddress: 'avery.lee@example.com',
  submittedAt: null,
  updatedAt: '2026-12-02T15:00:00Z',
  ...options.request,
});

// What the API returns for one person: lines 1-15 from the goal plus lines 16-20 from the request
const calculationsFor = (
  lines: GoalLines,
  payOption: SalaryRequestPayOption | null,
  partial: number | null,
) => {
  const hasPartial =
    payOption === SalaryRequestPayOption.Partial && partial !== null;
  const tempSeca = hasPartial ? partial * lines.secaFraction : null;
  const tempWithSeca =
    hasPartial && tempSeca !== null ? partial + tempSeca : null;
  const tempGross =
    tempWithSeca !== null ? tempWithSeca / (1 - lines.percentage403b) : null;
  const requestedGross =
    payOption === SalaryRequestPayOption.Delayed
      ? 0
      : payOption === SalaryRequestPayOption.Partial
        ? tempGross
        : lines.grossSalary;
  return {
    ...lines,
    tempSalary: hasPartial ? partial : null,
    tempSeca,
    tempWithSeca,
    tempGross,
    requestedGross,
  };
};

export interface FakeServer {
  mocks: ApolloErgonoMockMap;
  /** Every operation the page sent, with its variables */
  calls: Array<{ query: string; variables: Record<string, unknown> }>;
  current: () => RequestState | null;
}

const hcmPerson = (firstName: string, phone: string, email: string) => ({
  salaryRequestEligible: false,
  newStaffSalaryRequestEligible: true,
  usStaffGroup: UsStaffGroupEnum.NewStaff,
  staffInfo: {
    firstName,
    preferredName: firstName,
    lastName: 'Lee',
    primaryPhoneNumber: phone,
    emailAddress: email,
  },
});

/**
 * Plays the API for every operation, whatever the page names it: each root field answers from one
 * shared request, so saves show up in later reads the way they would on the server.
 */
export const fakeServer = (options: FakeServerOptions = {}): FakeServer => {
  const {
    household = 'A',
    userType = UserTypeEnum.UsStaff,
    usStaffGroup = UsStaffGroupEnum.NewStaff,
    staffAccountId = 'staff-account-1',
    goalSent = true,
    groupConfirmed = true,
    createRefusal,
    submitFails = false,
  } = options;
  const avery = options.averySalary
    ? { ...averyLines, salary: options.averySalary }
    : averyLines;
  const spouseJoining = household === 'B';

  let request: RequestState | null =
    options.request === null || options.request === undefined
      ? null
      : newRequest(options);
  const calls: FakeServer['calls'] = [];

  const toGql = (state: RequestState | null) =>
    state && {
      ...state,
      newStaffCalculations: calculationsFor(
        avery,
        state.payOption,
        state.partialSalary,
      ),
      spouseNewStaffCalculations: spouseJoining
        ? calculationsFor(
            jordanLines,
            state.payOption,
            state.spousePartialSalary,
          )
        : null,
      // Senior-only fields: a new staff page must never need them
      calculations: null,
      spouseCalculations: null,
    };

  const hcm = [
    hcmPerson('Avery', '555-0101', 'avery.lee@example.com'),
    ...(household === 'A'
      ? []
      : household === 'B'
        ? [hcmPerson('Jordan', '555-0102', 'jordan.lee@example.com')]
        : [
            {
              ...hcmPerson('Sam', '555-0103', 'sam.lee@example.com'),
              newStaffSalaryRequestEligible: false,
              salaryRequestEligible: true,
              usStaffGroup: UsStaffGroupEnum.SeniorStaff,
            },
          ]),
  ];

  const rootMocks = {
    user: {
      id: 'user-1',
      firstName: 'Avery',
      lastName: 'Lee',
      userType,
      usStaffGroup,
      spouseUsStaffGroup:
        household === 'B'
          ? UsStaffGroupEnum.NewStaff
          : household === 'C'
            ? UsStaffGroupEnum.SeniorStaff
            : null,
      staffAccountId,
      supervisesStaff: false,
      canViewNewStaffCohorts: false,
      mpdSupervisorAdmin: false,
    },
    userOption: (_root: unknown, args: { key: string }) => ({
      id: `option-${args.key}`,
      key: args.key,
      value:
        args.key === 'user_type_verified' && groupConfirmed ? 'true' : null,
    }),
    staffAccount: staffAccountId ? { id: staffAccountId } : null,
    hcm,
    payrollDates,
    newStaffQuestionnaire: null,
    newStaffGoalCalculation: goalSent ? { id: 'ns-goal-1' } : null,
    latestSalaryRequest: (
      _root: unknown,
      args: { status: SalaryRequestStatusEnum[] },
    ) =>
      request && args.status.includes(request.status) ? toGql(request) : null,
    salaryRequest: () => toGql(request),
    createSalaryRequest: (
      _root: unknown,
      args: { input: { requestType?: SalaryRequestFormType } },
    ) => {
      if (createRefusal) {
        throw new GraphQLError(createRefusal, {
          extensions: { code: 'NEW_STAFF_SALARY_REQUEST_INELIGIBLE' },
        });
      }
      request = newRequest({
        ...options,
        request: { requestType: args.input.requestType },
      });
      return { salaryRequest: toGql(request) };
    },
    updateSalaryRequest: (
      _root: unknown,
      args: { input: { attributes: Partial<RequestState> & { id: string } } },
    ) => {
      if (request) {
        const { id: _id, ...attributes } = args.input.attributes;
        request = { ...request, ...attributes };
      }
      return { salaryRequest: toGql(request) };
    },
    submitSalaryRequest: () => {
      if (submitFails) {
        throw new GraphQLError('Something went wrong');
      }
      if (request) {
        request = {
          ...request,
          status: SalaryRequestStatusEnum.Pending,
          submittedAt: '2026-12-09T16:00:00Z',
        };
      }
      return { salaryRequest: toGql(request) };
    },
    deleteSalaryRequest: () => {
      const id = request?.id ?? 'ns-request-1';
      request = null;
      return { id };
    },
  };

  // Every operation name gets the same root fields, so the answer keys don't depend on what the
  // build names its queries and mutations
  const mocks = new Proxy(
    {},
    { get: () => rootMocks, has: () => true },
  ) as ApolloErgonoMockMap;

  return { mocks, calls, current: () => request };
};

interface RenderOptions extends FakeServerOptions {
  page: 'landing' | 'request';
}

export const renderPage = ({ page, viewMode, ...options }: RenderOptions) => {
  const server = fakeServer(options);
  const onCall = jest.fn(
    ({
      operation,
    }: {
      operation: { query: DocumentNode; variables: Record<string, unknown> };
    }) => {
      server.calls.push({
        query: print(operation.query),
        variables: operation.variables,
      });
    },
  );
  const push = jest.fn(async (_target: unknown) => true);
  const Page = loadPage(page === 'landing' ? landingPagePath : requestPagePath);
  const utils = render(
    <ThemeProvider theme={theme}>
      <SnackbarProvider>
        <TestRouter
          router={{
            push,
            query: {
              accountListId: 'account-list-1',
              ...(page === 'request' ? { calculationId: 'ns-request-1' } : {}),
              ...(viewMode ? { mode: 'view' } : {}),
            },
          }}
        >
          <GqlMockedProvider mocks={server.mocks} onCall={onCall}>
            <Page />
          </GqlMockedProvider>
        </TestRouter>
      </SnackbarProvider>
    </ThemeProvider>,
  );
  return { ...utils, server, push };
};

/** The calls whose operation uses this root field, e.g. 'updateSalaryRequest' */
export const callsTo = (server: FakeServer, rootField: string) =>
  server.calls.filter(({ query }) =>
    new RegExp(`\\b${rootField}\\s*\\(`).test(query),
  );

/** Every attribute any update sent, merged in order */
export const savedAttributes = (server: FakeServer) =>
  callsTo(server, 'updateSalaryRequest').map(
    ({ variables }) =>
      (variables.input as { attributes: Record<string, unknown> }).attributes,
  );

export const stepHeading = (name: string) =>
  screen.findByRole('heading', { name, level: undefined });

/** The table row for a numbered line of the form */
export const lineRow = (lineNumber: number | string) => {
  const rows = screen.getAllByRole('row');
  const row = rows.find((candidate) =>
    new RegExp(`^\\s*${lineNumber}(?!\\d)`).test(candidate.textContent ?? ''),
  );
  if (!row) {
    throw new Error(`No row for line ${lineNumber}`);
  }
  return row;
};

/** The row whose text matches, for unnumbered rows such as Salary Cap */
export const rowMatching = (pattern: RegExp) => {
  const row = screen
    .getAllByRole('row')
    .find((candidate) => pattern.test(candidate.textContent ?? ''));
  if (!row) {
    throw new Error(`No row matching ${pattern}`);
  }
  return row;
};

export const continueButton = () =>
  screen.getByRole('button', { name: 'Continue' });

/** Continue is blocked: it is disabled, or pressing it leaves the step in place */
export const expectContinueBlocked = async (currentStep: string) => {
  const button = continueButton();
  if (!(button as HTMLButtonElement).disabled) {
    userEvent.click(button);
    // Give any async step change time to happen before checking it didn't
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  expect(
    screen.getByRole('heading', { name: currentStep }),
  ).toBeInTheDocument();
};

/** A money input, whether the build renders it as text or as a number field */
export const amountInputs = (name: RegExp) => [
  ...screen.queryAllByRole('textbox', { name }),
  ...screen.queryAllByRole('spinbutton', { name }),
];

/** Links and buttons both open things; the spec doesn't fix which */
export const findLinkOrButton = async (name: RegExp | string) => {
  await waitFor(() =>
    expect(
      [
        ...screen.queryAllByRole('link', { name }),
        ...screen.queryAllByRole('button', { name }),
      ].length,
    ).toBeGreaterThan(0),
  );
  return [
    ...screen.queryAllByRole('link', { name }),
    ...screen.queryAllByRole('button', { name }),
  ][0];
};

/** Where the page navigated: push(url) or push({ pathname }), plus a clicked link's href */
export const navigatedTo = (push: jest.Mock, link?: HTMLElement) => [
  ...push.mock.calls.map(([target]) =>
    typeof target === 'string'
      ? target
      : `${(target as { pathname?: string })?.pathname ?? ''}?${new URLSearchParams(
          (target as { query?: Record<string, string> })?.query ?? {},
        ).toString()}`,
  ),
  ...(link?.getAttribute('href') ? [link.getAttribute('href') as string] : []),
];

export const pressContinue = async (nextStep: string) => {
  await waitFor(() => expect(continueButton()).toBeEnabled());
  userEvent.click(continueButton());
  expect(await stepHeading(nextStep)).toBeInTheDocument();
};

export const STEP = {
  info: 'Your Information',
  salary: 'Salary Calculation',
  pay: 'Pay While Raising Support',
  summary: 'Summary',
  receipt: 'Receipt',
} as const;

/** A request with step 1 answered, so the form can move on */
export const answeredRequest = (
  extra: Partial<RequestState> = {},
): Partial<RequestState> => ({
  previouslyHired: false,
  ...extra,
});

/** Opens the request page and walks to step 3 */
export const openPayStep = async (options: FakeServerOptions) => {
  const utils = renderPage({ page: 'request', ...options });
  expect(await stepHeading(STEP.info)).toBeInTheDocument();
  await pressContinue(STEP.salary);
  await pressContinue(STEP.pay);
  return utils;
};

/** A request ready to send: Full Pay with a pay start date */
export const readyRequest = (
  extra: Partial<RequestState> = {},
): Partial<RequestState> => ({
  previouslyHired: false,
  payOption: SalaryRequestPayOption.Full,
  effectiveDate: payrollDates[0].startDate,
  ...extra,
});

/** Opens the request page and walks to the Summary step */
export const openSummary = async (options: FakeServerOptions) => {
  const utils = await openPayStep(options);
  await pressContinue(STEP.summary);
  return utils;
};

export const typeAmount = (input: HTMLElement, amount: string) => {
  userEvent.clear(input);
  userEvent.type(input, amount);
  userEvent.tab();
};

export const confirmDialog = async () => {
  const dialog = await screen.findByRole('dialog');
  const confirm = within(dialog)
    .getAllByRole('button')
    .find((button) => !/go back/i.test(button.textContent ?? ''));
  if (!confirm) {
    throw new Error('No confirm button in the dialog');
  }
  await waitFor(() => expect(confirm).toBeEnabled());
  userEvent.click(confirm);
};

export { SalaryRequestPayOption, SalaryRequestStatusEnum, UsStaffGroupEnum };
