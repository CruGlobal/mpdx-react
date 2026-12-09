import { Box, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useFormatters } from 'src/components/HrTools/Shared/useFormatters';
import theme from 'src/theme';
import { IncomeExpensesAverages } from './IncomeExpensesChart';
import { AverageLine, AverageSeries, averageSeries } from './averageLines';

const Amount: React.FC<{ children: string }> = ({ children }) => (
  <Box component="span" sx={{ fontSize: 14, fontWeight: 600 }}>
    {children}
  </Box>
);

interface SeriesKeyProps {
  series: AverageSeries;
}

// The bars' swatch and name, then the line's swatch and the average
const SeriesKey: React.FC<SeriesKeyProps> = ({ series }) => {
  const { t } = useTranslation();
  const { formatCurrency } = useFormatters();

  return (
    <Box
      display="flex"
      justifyContent="space-between"
      alignItems="center"
      gap={2}
    >
      <Box display="flex" alignItems="center" gap={1}>
        <svg aria-hidden="true" width={14} height={14}>
          <rect width={14} height={14} rx={2} fill={series.barColor} />
        </svg>
        <Typography variant="body2">{series.name}</Typography>
      </Box>
      {series.value !== undefined && (
        <Box display="flex" alignItems="center" gap={1}>
          <svg aria-hidden="true" width={28} height={8}>
            <AverageLine x1={0} x2={28} y1={4} series={series} start={0} />
          </svg>
          <Typography variant="body2">
            {t('avg')} <Amount>{formatCurrency(series.value)}</Amount>
          </Typography>
        </Box>
      )}
    </Box>
  );
};

// Each average is rounded to cents first, so the difference matches the two
// amounts shown
const averageDifference = ({ income, expenses }: IncomeExpensesAverages) =>
  income === undefined || expenses === undefined
    ? undefined
    : (Math.round(income * 100) - Math.round(expenses * 100)) / 100;

interface AverageKeyProps {
  averages: IncomeExpensesAverages;
  // Says which months the averages cover
  note: string;
}

// One row on wider screens. On a phone each series gets its own row, name on
// the left and average on the right.
export const AverageKey: React.FC<AverageKeyProps> = ({ averages, note }) => {
  const { t } = useTranslation();
  const { formatCurrency } = useFormatters();
  const difference = averageDifference(averages);

  return (
    <Box mb={1}>
      <Box
        data-testid="MonthlySummaryAverageKey"
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          flexWrap: 'wrap',
          alignItems: { sm: 'center' },
          columnGap: 4,
          rowGap: 1,
        }}
      >
        {averageSeries(t, averages).map((series) => (
          <SeriesKey key={series.key} series={series} />
        ))}
        {difference !== undefined && (
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 2,
              borderColor: 'divider',
              borderLeft: { sm: 1 },
              borderTop: { xs: 1, sm: 0 },
              pl: { sm: 4 },
              pt: { xs: 1, sm: 0 },
            }}
          >
            <Typography variant="body2">{t('Avg. difference')}</Typography>
            <Amount>{`${difference > 0 ? '+' : ''}${formatCurrency(difference)}`}</Amount>
          </Box>
        )}
      </Box>
      <Typography mt={1} sx={{ fontSize: 13, color: theme.palette.grey[600] }}>
        {note}
      </Typography>
    </Box>
  );
};
