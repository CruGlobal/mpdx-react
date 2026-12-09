import { Box, useMediaQuery } from '@mui/material';
import { DateTime } from 'luxon';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Text,
  TextProps,
  Tooltip,
  TooltipProps,
  XAxis,
  YAxis,
} from 'recharts';
import { useFormatters } from 'src/components/HrTools/Shared/useFormatters';
import { MonthlySummaryChartData } from 'src/components/Reports/MPGAIncomeExpensesReport/Charts/MonthlySummaryChart/MonthlySummaryChart';
import { MonthlySummaryTooltip } from 'src/components/Reports/MPGAIncomeExpensesReport/Charts/MonthlySummaryChart/MonthlySummaryTooltip';
import { useLocale } from 'src/hooks/useLocale';
import { currencyFormat, dateFormatMonthOnly } from 'src/lib/intlFormat';
import theme from 'src/theme';
import { AverageKey } from './AverageKey';
import { averageReferenceLines, averageSeries } from './averageLines';

// A month before the staff member started has no amounts, so it has no bars.
// `isoMonth` is the YYYY-MM month for the axis labels, or empty when the API
// leaves the month unnamed.
export type IncomeExpensesMonth = { isoMonth: string } & (
  | MonthlySummaryChartData
  | { month: string; income: null; expenses: null; net: null }
);

export interface IncomeExpensesAverages {
  income?: number;
  expenses?: number;
}

interface IncomeExpensesChartProps {
  data: IncomeExpensesMonth[];
  averages: IncomeExpensesAverages;
  // Says which months the averages cover
  note: string;
}

interface MonthTickProps extends Omit<TextProps, 'ref'> {
  payload?: { index: number };
  data: IncomeExpensesMonth[];
  locale: string;
  isPhone: boolean;
}

// The month's short name, or its one-letter name on a phone, formatted from
// the month itself so it works in every locale. Months with no amounts are
// grayed out.
const MonthTick: React.FC<MonthTickProps> = ({
  payload,
  data,
  locale,
  isPhone,
  ...props
}) => {
  const month = payload ? data[payload.index] : undefined;
  const date = DateTime.fromISO(month?.isoMonth ?? '');
  return (
    <Text
      {...props}
      fill={month?.income === null ? theme.palette.grey[500] : props.fill}
    >
      {dateFormatMonthOnly(
        date.isValid ? date : null,
        locale,
        isPhone ? 'narrow' : 'short',
      )}
    </Text>
  );
};

interface ChartTooltipProps extends TooltipProps<number, string> {
  incomeName: string;
}

const ChartTooltip: React.FC<ChartTooltipProps> = ({
  active,
  payload,
  label,
  incomeName,
}) => {
  const { formatCurrency } = useFormatters();
  if (!active) {
    return null;
  }
  // Months before the staff member started have nothing to show
  const month = payload?.[0]?.payload as IncomeExpensesMonth | undefined;
  if (month === undefined || month.income === null) {
    return null;
  }

  return (
    <MonthlySummaryTooltip
      label={label}
      month={month}
      incomeName={incomeName}
      formatAmount={formatCurrency}
    />
  );
};

export const IncomeExpensesChart: React.FC<IncomeExpensesChartProps> = ({
  data,
  averages,
  note,
}) => {
  const { t } = useTranslation();
  const locale = useLocale();
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'));

  const series = averageSeries(t, averages);
  const firstMonth = data.findIndex((month) => month.income !== null);

  const formatAxisAmount = (value: number) =>
    isPhone
      ? new Intl.NumberFormat(locale, {
          style: 'currency',
          currency: 'USD',
          notation: 'compact',
        }).format(value)
      : currencyFormat(value, 'USD', locale);

  return (
    <>
      <AverageKey averages={averages} note={note} />
      {/* The plot gets at least 200px on a phone however the key wraps; the
          45px is the x-axis and margins */}
      <Box sx={{ height: 'calc(clamp(200px, 60vw, 280px) + 45px)' }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            barGap={0}
            margin={{ top: 10, right: 10, left: 0, bottom: 5 }}
          >
            <XAxis
              dataKey="month"
              interval={0}
              tick={(props) => (
                <MonthTick
                  {...props}
                  data={data}
                  locale={locale}
                  isPhone={isPhone}
                />
              )}
            />
            <YAxis hide={firstMonth < 0} tickFormatter={formatAxisAmount} />
            <Tooltip content={<ChartTooltip incomeName={series[0].name} />} />
            {series.map(({ key, name, barColor }) => (
              <Bar key={key} dataKey={key} name={name} fill={barColor} />
            ))}
            {firstMonth >= 0 &&
              averageReferenceLines(series, firstMonth / data.length)}
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </>
  );
};
