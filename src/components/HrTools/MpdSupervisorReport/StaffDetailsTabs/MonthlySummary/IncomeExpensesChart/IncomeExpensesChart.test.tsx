import 'src/components/Reports/MPGAIncomeExpensesReport/Charts/sharedRechartMock';
import { ThemeProvider } from '@mui/material/styles';
import { waitFor, within } from '@testing-library/react';
import matchMediaMock from '__tests__/util/matchMediaMock';
import { render } from '__tests__/util/testingLibraryReactMock';
import theme from 'src/theme';
import {
  IncomeExpensesAverages,
  IncomeExpensesChart,
  IncomeExpensesMonth,
} from './IncomeExpensesChart';

const months = [
  '2025-12',
  '2026-01',
  '2026-02',
  '2026-03',
  '2026-04',
  '2026-05',
  '2026-06',
  '2026-07',
  '2026-08',
  '2026-09',
  '2026-10',
  '2026-11',
].map((isoMonth) => ({ isoMonth, month: `Label ${isoMonth}` }));

// A staff member who started in July: no amounts before then
const newStaffData: IncomeExpensesMonth[] = months.map((month, index) =>
  index < 7
    ? { ...month, income: null, expenses: null, net: null }
    : { ...month, income: 5000, expenses: 4800, net: 200 },
);

const fullYearData: IncomeExpensesMonth[] = months.map((month) => ({
  ...month,
  income: 5000,
  expenses: 4800,
  net: 200,
}));

const emptyData: IncomeExpensesMonth[] = months.map((month) => ({
  ...month,
  income: null,
  expenses: null,
  net: null,
}));

interface TestComponentProps {
  data?: IncomeExpensesMonth[];
  averages?: IncomeExpensesAverages;
  note?: string;
}

const TestComponent: React.FC<TestComponentProps> = ({
  data = fullYearData,
  averages = { income: 56150 / 11, expenses: 53450 / 11 },
  note = 'Monthly averages for the last 11 full months.',
}) => (
  <ThemeProvider theme={theme}>
    <IncomeExpensesChart data={data} averages={averages} note={note} />
  </ThemeProvider>
);

const tickLabels = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll('.xAxis .recharts-cartesian-axis-tick text'),
  ) as SVGTextElement[];

describe('IncomeExpensesChart', () => {
  afterEach(() => {
    matchMediaMock({ width: window.innerWidth });
  });

  describe('chart', () => {
    it('colors the bars with the chart colors', async () => {
      const { findByRole } = render(<TestComponent />);

      const region = await findByRole('region');

      await waitFor(() =>
        expect(
          region.querySelectorAll('.recharts-bar-rectangle path'),
        ).toHaveLength(24),
      );
      const fills = new Set(
        Array.from(region.querySelectorAll('.recharts-bar-rectangle path')).map(
          (bar) => bar.getAttribute('fill'),
        ),
      );
      expect(fills).toEqual(
        new Set([
          theme.palette.chartContributions.main,
          theme.palette.chartExpenses.main,
        ]),
      );
    });

    it('draws each average as a 3px patterned line on a white edge', async () => {
      const { findByRole } = render(<TestComponent />);

      const region = await findByRole('region');

      await waitFor(() =>
        expect(
          region.querySelectorAll('.recharts-reference-line line'),
        ).toHaveLength(4),
      );
      expect(
        Array.from(
          region.querySelectorAll('.recharts-reference-line line'),
        ).map((line) => [
          line.getAttribute('stroke'),
          line.getAttribute('stroke-width'),
          line.getAttribute('stroke-dasharray'),
          line.getAttribute('stroke-dashoffset'),
        ]),
      ).toEqual([
        ['#fff', '5', '14 4', '1'],
        ['#1B5E20', '3', '12 6', null],
        ['#fff', '5', '5 2', '1'],
        ['#B71C1C', '3', '3 4', null],
      ]);
    });

    it('draws no bars for the months before the first recorded month and grays their names', async () => {
      const { container, findByRole } = render(
        <TestComponent data={newStaffData} />,
      );

      const region = await findByRole('region');

      await waitFor(() =>
        expect(
          region.querySelectorAll('.recharts-bar-rectangle path'),
        ).toHaveLength(10),
      );
      expect(
        tickLabels(container).map((tick) => [
          tick.textContent,
          tick.getAttribute('fill'),
        ]),
      ).toEqual([
        ['Dec', '#9e9e9e'],
        ['Jan', '#9e9e9e'],
        ['Feb', '#9e9e9e'],
        ['Mar', '#9e9e9e'],
        ['Apr', '#9e9e9e'],
        ['May', '#9e9e9e'],
        ['Jun', '#9e9e9e'],
        ['Jul', '#666'],
        ['Aug', '#666'],
        ['Sep', '#666'],
        ['Oct', '#666'],
        ['Nov', '#666'],
      ]);
    });

    it('starts the average lines at the first recorded month', async () => {
      const { container, findByRole } = render(
        <TestComponent data={newStaffData} />,
      );

      const region = await findByRole('region');

      await waitFor(() =>
        expect(
          region.querySelectorAll('.recharts-reference-line line'),
        ).toHaveLength(4),
      );
      // Ticks sit in the middle of each month's band
      const [jun, jul] = tickLabels(container)
        .slice(6, 8)
        .map((tick) => Number(tick.getAttribute('x')));
      const julyStart = jul - (jul - jun) / 2;
      region
        .querySelectorAll('.recharts-reference-line line')
        .forEach((line) =>
          expect(Number(line.getAttribute('x1'))).toBeCloseTo(julyStart),
        );
    });

    it('starts the average lines at the left edge with a full year', async () => {
      const { container, findByRole } = render(<TestComponent />);

      const region = await findByRole('region');

      await waitFor(() =>
        expect(
          region.querySelectorAll('.recharts-reference-line line'),
        ).toHaveLength(4),
      );
      const [dec, jan] = tickLabels(container)
        .slice(0, 2)
        .map((tick) => Number(tick.getAttribute('x')));
      expect(
        Number(
          region
            .querySelector('.recharts-reference-line line')
            ?.getAttribute('x1'),
        ),
      ).toBeCloseTo(dec - (jan - dec) / 2);
    });

    // Labels like "2026年7月" don't start with the month, so the ticks come
    // from the month itself, not its label
    it('labels the y-axis in dollars and the months by short name on wider screens', async () => {
      const { container, findByRole } = render(<TestComponent />);

      const region = await findByRole('region');

      await waitFor(() =>
        expect(within(region).getByText('$6,000')).toBeInTheDocument(),
      );
      expect(tickLabels(container)[0]).toHaveTextContent(/^Dec$/);
    });

    it('leaves the label blank for a month the API left unnamed', async () => {
      const { container, findByRole } = render(
        <TestComponent
          data={fullYearData.map((month, index) =>
            index === 0 ? { ...month, isoMonth: '' } : month,
          )}
        />,
      );

      await findByRole('region');

      await waitFor(() =>
        expect(tickLabels(container).map((tick) => tick.textContent)).toContain(
          'Jan',
        ),
      );
      expect(container).not.toHaveTextContent('Dec');
    });

    it('labels the y-axis in thousands and the months by first letter on a phone', async () => {
      matchMediaMock({ width: 390 });
      const { container, findByRole } = render(<TestComponent />);

      const region = await findByRole('region');

      await waitFor(() =>
        expect(within(region).getByText('$6K')).toBeInTheDocument(),
      );
      expect(within(region).getByText('$1.5K')).toBeInTheDocument();
      expect(tickLabels(container).map((tick) => tick.textContent)).toEqual([
        'D',
        'J',
        'F',
        'M',
        'A',
        'M',
        'J',
        'J',
        'A',
        'S',
        'O',
        'N',
      ]);
    });

    it('draws no bars, lines or amounts when no month has data', async () => {
      const { findByRole } = render(
        <TestComponent data={emptyData} averages={{}} />,
      );

      const region = await findByRole('region');

      await waitFor(() =>
        expect(region.querySelector('svg.recharts-surface')).toBeTruthy(),
      );
      expect(
        region.querySelectorAll('.recharts-bar-rectangle path'),
      ).toHaveLength(0);
      expect(region.querySelectorAll('.recharts-reference-line')).toHaveLength(
        0,
      );
      expect(within(region).queryByText(/\$/)).not.toBeInTheDocument();
    });
  });
});
