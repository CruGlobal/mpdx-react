import { ThemeProvider } from '@mui/material/styles';
import userEvent from '@testing-library/user-event';
import { ApolloErgonoMockMap } from 'graphql-ergonomock';
import { Settings } from 'luxon';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { render } from '__tests__/util/testingLibraryReactMock';
import {
  afterTestResizeObserver,
  beforeTestResizeObserver,
} from '__tests__/util/windowResizeObserver';
import theme from 'src/theme';
import { MonthlyPayrollSummaryQuery } from './MonthlyPayrollSummary.generated';
import { StaffTabMonthlySummary } from './MonthlySummary';
import { mockMonthlySummary } from './monthlySummaryMocks';

type MonthlySummary = MonthlyPayrollSummaryQuery['monthlyPayrollSummary'];

jest.mock('recharts', () => {
  const OriginalModule = jest.requireActual('recharts');
  return {
    ...OriginalModule,
    ResponsiveContainer: ({ children }) => (
      <OriginalModule.ResponsiveContainer width={800} height={800}>
        {children}
      </OriginalModule.ResponsiveContainer>
    ),
  };
});

interface TestComponentProps {
  monthlySummary: MonthlySummary;
  staffAccountId?: string;
  mocks?: ApolloErgonoMockMap;
}

const TestComponent: React.FC<TestComponentProps> = ({
  monthlySummary,
  staffAccountId = '1000000001',
  mocks = {},
}) => {
  return (
    <ThemeProvider theme={theme}>
      <GqlMockedProvider<{ MonthlyPayrollSummary: MonthlyPayrollSummaryQuery }>
        mocks={
          {
            MonthlyPayrollSummary: { monthlyPayrollSummary: monthlySummary },
            ...mocks,
          } as ApolloErgonoMockMap
        }
      >
        <StaffTabMonthlySummary staffAccountId={staffAccountId} />
      </GqlMockedProvider>
    </ThemeProvider>
  );
};

const columnHeaders = [
  'Month',
  'Contributions',
  'Solid Monthly Support',
  'Monthly Goal',
  '% of Goal',
  'Expenses',
  'Net',
  'End Balance',
];

const defaultLocale = Settings.defaultLocale;
describe('StaffTabMonthlySummary', () => {
  beforeEach(() => {
    beforeTestResizeObserver();
  });

  afterEach(() => {
    afterTestResizeObserver();
    Settings.defaultLocale = defaultLocale;
  });

  it('renders the headers and a row per month newest first, showing negative net and end balance in parentheses without a minus sign', async () => {
    const { findByRole } = render(
      <TestComponent monthlySummary={mockMonthlySummary} />,
    );

    expect(await findByRole('table')).toHaveTableStructure({
      columnHeaders,
      cells: [
        [
          'Mar 2023',
          '$3,000.00',
          '$4,500.00',
          'No goal set',
          '—',
          '($3,200.00)',
          '($200.00)',
          '($100.00)',
        ],
        [
          'Feb 2023',
          '$4,200.00',
          '$4,500.00',
          '$4,000.00',
          '112.5%',
          '($4,500.00)',
          '($300.00)',
          '$9,700.00',
        ],
        [
          'Jan 2023',
          '$4,000.00',
          '$3,000.00',
          '$4,000.00',
          '75.0%',
          '($3,500.00)',
          '$500.00',
          '$10,000.00',
        ],
      ],
    });
  });

  it('surfaces a query failure instead of the empty state', async () => {
    const { findByRole, queryByRole, queryByText } = render(
      <TestComponent
        monthlySummary={[]}
        mocks={{
          MonthlyPayrollSummary: {
            monthlyPayrollSummary: () => {
              throw new Error('Not authorized');
            },
          },
        }}
      />,
    );

    expect(await findByRole('alert')).toHaveTextContent('Not authorized');
    expect(queryByRole('table')).not.toBeInTheDocument();
    expect(queryByText('No data available.')).not.toBeInTheDocument();
  });

  it('renders a blank month, No goal set, and a placeholder in every amount when the summary fields are null', async () => {
    const { findByRole } = render(
      <TestComponent
        monthlySummary={[
          {
            month: null,
            contributions: null,
            expenses: null,
            net: null,
            endBalance: null,
            solidMonthlySupport: null,
            monthlyGoal: null,
            percentOfGoal: null,
          },
        ]}
      />,
    );

    expect(await findByRole('table')).toHaveTableStructure({
      columnHeaders,
      cells: [['', '—', '—', 'No goal set', '—', '—', '—', '—']],
    });
  });

  it('colors net green when positive, red when negative, and the default text color when zero or unknown', async () => {
    const { findByRole, getByRole } = render(
      <TestComponent
        monthlySummary={[
          {
            month: '2023-01',
            contributions: 4000,
            expenses: 3500,
            net: 500,
            endBalance: 10000,
          },
          {
            month: '2023-02',
            contributions: 4200,
            expenses: 4500,
            net: -300,
            endBalance: 9700,
          },
          {
            month: '2023-03',
            contributions: 4000,
            expenses: 4000,
            net: 0,
            endBalance: 9700,
          },
          {
            month: '2023-04',
            contributions: 4000,
            expenses: 4000,
            net: null,
            endBalance: 9700,
          },
        ]}
      />,
    );

    await findByRole('table');

    expect(getByRole('cell', { name: '$500.00' })).toHaveStyle({
      color: theme.palette.success.main,
    });
    expect(getByRole('cell', { name: '($300.00)' })).toHaveStyle({
      color: theme.palette.error.main,
    });
    expect(getByRole('cell', { name: '$0.00' })).toHaveStyle({
      color: 'inherit',
    });
    expect(getByRole('cell', { name: '—' })).toHaveStyle({
      color: 'inherit',
    });
  });

  it('renders an empty-state row when the monthly summary is empty', async () => {
    const { findByRole } = render(<TestComponent monthlySummary={[]} />);

    expect(await findByRole('table')).toHaveTableStructure({
      columnHeaders,
      cells: ['No data available.'],
    });
  });

  it('switches to the chart view and back when the toggle is clicked', async () => {
    const { findByRole, getByRole, queryByRole, queryByText } = render(
      <TestComponent monthlySummary={mockMonthlySummary} />,
    );

    userEvent.click(await findByRole('button', { name: 'Chart view' }));

    expect(await findByRole('region')).toBeInTheDocument();
    expect(queryByRole('table')).not.toBeInTheDocument();

    userEvent.click(getByRole('button', { name: 'Table view' }));

    expect(getByRole('table')).toBeInTheDocument();
    expect(queryByText(/Monthly averages/)).not.toBeInTheDocument();
  });

  it('draws the contributions and expenses averages of the finished months on the chart', async () => {
    const { findByRole, findByTestId, getByText } = render(
      <TestComponent
        monthlySummary={[
          { ...mockMonthlySummary[0], contributions: 4000, expenses: 3000 },
          { ...mockMonthlySummary[1], contributions: 5000, expenses: 3600 },
          // The current month is left out of the averages
          { ...mockMonthlySummary[2], contributions: 100, expenses: 100 },
        ]}
      />,
    );

    userEvent.click(await findByRole('button', { name: 'Chart view' }));

    expect(await findByTestId('MonthlySummaryAverageKey')).toHaveTextContent(
      'Contributionsavg $4,500.00Expensesavg $3,300.00Avg. difference+$1,200.00',
    );
    expect(
      getByText(/^Monthly averages for the last 2 full months/),
    ).toHaveTextContent(/\(Jan.+Feb 2023\)\. March is still in progress\.$/);
  });

  it.each(['en-US', 'ar-EG'])(
    'charts labelled empty months without a zero amount in a %s browser (ar-EG has Arabic digits)',
    async (browserLocale) => {
      Settings.defaultLocale = browserLocale;
      const { container, findByRole, getByText, queryByRole, queryByText } =
        render(<TestComponent monthlySummary={[]} />);

      userEvent.click(await findByRole('button', { name: 'Chart view' }));

      expect(await findByRole('region')).toBeInTheDocument();
      expect(queryByRole('table')).not.toBeInTheDocument();
      expect(queryByText(/\$/)).not.toBeInTheDocument();
      expect(getByText('No data available.')).toBeInTheDocument();

      // Tests run pinned to 2020-01-01, so the window ends on the current month.
      const ticks = Array.from(
        container.querySelectorAll(
          '.recharts-cartesian-axis .recharts-cartesian-axis-tick tspan',
        ),
      ).map((tick) => tick.textContent);
      expect(ticks).toEqual([
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec',
        'Jan',
      ]);
    },
  );
});
