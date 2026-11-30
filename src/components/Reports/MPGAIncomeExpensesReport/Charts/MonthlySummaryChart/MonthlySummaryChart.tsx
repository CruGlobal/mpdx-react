import { useMemo } from 'react';
import { Box, GlobalStyles } from '@mui/material';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  LabelList,
  Legend,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLocale } from 'src/hooks/useLocale';
import { currencyFormat } from 'src/lib/intlFormat';
import theme from 'src/theme';
import { ChartFrame } from '../ChartFrame';
import { ChartLegendContent } from '../ChartLegendContent/ChartLegendContent';
import { MonthlySummaryTooltip } from './MonthlySummaryTooltip';

export interface MonthlySummaryChartData {
  month: string;
  income: number;
  expenses: number;
  net: number;
}

interface MonthlySummaryChartProps {
  data: MonthlySummaryChartData[];
  currency: string;
  loading?: boolean;
  aspect: number;
  width: number;
  overrideIncomeText?: string;
  noDataLabel?: string;
}

interface MonthlyTotal extends MonthlySummaryChartData {
  tallest: number;
}

const chartColors = [theme.palette.success.main, theme.palette.error.main];

export const MonthlySummaryChart: React.FC<MonthlySummaryChartProps> = ({
  data,
  currency,
  loading,
  aspect,
  width,
  overrideIncomeText,
  noDataLabel,
}) => {
  const { t } = useTranslation();
  const locale = useLocale();

  const maskAmounts = noDataLabel !== undefined;

  const formatAmount = (value: number) =>
    maskAmounts
      ? noDataLabel
      : currencyFormat(value, currency, locale, { showTrailingZeros: true });

  const monthlyTotals = useMemo(
    (): MonthlyTotal[] =>
      data.map((month) => ({
        ...month,
        tallest: Math.max(month.income, month.expenses),
      })),
    [data],
  );

  return (
    <>
      <GlobalStyles
        styles={{
          '.labels-print-only .recharts-label-list': { display: 'none' },
          '@media print': {
            '.labels-print-only .recharts-label-list': { display: 'block' },
          },
        }}
      />
      <Box className="labels-print-only">
        <ChartFrame width={width} aspect={aspect} loading={loading}>
          <BarChart
            data={monthlyTotals}
            barGap={0}
            margin={{ top: 15, right: 30, left: 20, bottom: 5 }}
          >
            <XAxis
              dataKey="month"
              tickFormatter={(value) =>
                typeof value === 'string' ? value.split(' ')[0] : value
              }
            />
            <XAxis dataKey="month" xAxisId="net" hide />
            <YAxis
              hide={maskAmounts}
              tickFormatter={(value) => currencyFormat(value, currency, locale)}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) {
                  return null;
                }

                return (
                  <MonthlySummaryTooltip
                    label={label}
                    month={payload[0].payload as MonthlyTotal}
                    incomeName={overrideIncomeText ?? t('Income')}
                    formatAmount={formatAmount}
                  />
                );
              }}
            />
            <Bar
              dataKey="income"
              name={overrideIncomeText ?? t('Income')}
              fill={chartColors[0]}
            />
            <Bar
              dataKey="expenses"
              name={t('Expenses')}
              fill={chartColors[1]}
            />
            <Bar
              dataKey="tallest"
              xAxisId="net"
              shape={() => <g />}
              isAnimationActive={false}
            >
              {!maskAmounts && (
                <LabelList
                  dataKey="net"
                  position="top"
                  style={{
                    fill: theme.palette.chartBlack.main,
                    fontSize: theme.typography.body2.fontSize,
                  }}
                  formatter={(value: number) =>
                    currencyFormat(value, currency, locale, {
                      showTrailingZeros: true,
                    })
                  }
                />
              )}
            </Bar>
            <Legend
              verticalAlign="top"
              align="center"
              wrapperStyle={{ marginBottom: 5 }}
              content={({ payload }) => (
                <ChartLegendContent payload={payload} />
              )}
              payload={[
                {
                  value: overrideIncomeText ?? t('Income'),
                  type: 'square',
                  color: chartColors[0],
                },
                {
                  value: t('Expenses'),
                  type: 'square',
                  color: chartColors[1],
                },
              ]}
            />
          </BarChart>
        </ChartFrame>
      </Box>
    </>
  );
};
