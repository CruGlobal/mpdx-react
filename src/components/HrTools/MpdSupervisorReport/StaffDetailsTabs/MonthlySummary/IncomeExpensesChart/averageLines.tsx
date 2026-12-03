import { TFunction } from 'i18next';
import { ReferenceLine } from 'recharts';
import theme from 'src/theme';
import { IncomeExpensesAverages } from './IncomeExpensesChart';

export interface AverageSeries {
  key: string;
  name: string;
  barColor: string;
  lineColor: string;
  // Dash and gap lengths
  pattern: [number, number];
  value?: number;
}

// Long dashes for contributions and dots for expenses, so the two lines differ
// by more than color
export const averageSeries = (
  t: TFunction,
  averages: IncomeExpensesAverages,
): AverageSeries[] => [
  {
    key: 'income',
    name: t('Contributions'),
    barColor: theme.palette.chartContributions.main,
    lineColor: theme.palette.chartContributions.dark,
    pattern: [12, 6],
    value: averages.income,
  },
  {
    key: 'expenses',
    name: t('Expenses'),
    barColor: theme.palette.chartExpenses.main,
    lineColor: theme.palette.chartExpenses.dark,
    pattern: [3, 4],
    value: averages.expenses,
  },
];

interface AverageLineProps {
  x1?: number;
  x2?: number;
  y1?: number;
  series: AverageSeries;
  // Where the line starts, as a share of its length
  start: number;
}

// A 3px patterned line on a 1px white edge. The edge's dashes are 2px longer
// and start 1px sooner, so the edge wraps the ends of each dash too.
export const AverageLine: React.FC<AverageLineProps> = ({
  x1 = 0,
  x2 = 0,
  y1 = 0,
  series: { lineColor, pattern },
  start,
}) => {
  const left = Math.min(x1, x2);
  const right = Math.max(x1, x2);
  const from = left + (right - left) * start;
  const [dash, gap] = pattern;

  return (
    <g>
      <line
        x1={from}
        y1={y1}
        x2={right}
        y2={y1}
        stroke={theme.palette.common.white}
        strokeWidth={5}
        strokeDasharray={`${dash + 2} ${gap - 2}`}
        strokeDashoffset={1}
      />
      <line
        x1={from}
        y1={y1}
        x2={right}
        y2={y1}
        stroke={lineColor}
        strokeWidth={3}
        strokeDasharray={`${dash} ${gap}`}
      />
    </g>
  );
};

// Recharts only finds its own elements among the chart's direct children, so
// this returns ReferenceLine elements instead of being a component. `start`
// is the first recorded month's share of the months shown.
export const averageReferenceLines = (series: AverageSeries[], start: number) =>
  series.flatMap((average) =>
    average.value === undefined
      ? []
      : [
          <ReferenceLine
            key={average.key}
            y={average.value}
            shape={(props: AverageLineProps) => (
              <AverageLine {...props} series={average} start={start} />
            )}
          />,
        ],
  );
