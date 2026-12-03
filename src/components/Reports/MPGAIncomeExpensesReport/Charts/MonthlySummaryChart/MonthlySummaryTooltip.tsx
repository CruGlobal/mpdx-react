import { Box, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import theme from 'src/theme';

interface MonthlySummaryTooltipProps {
  label: string;
  month: { income: number; expenses: number; net: number };
  incomeName: string;
  formatAmount: (value: number) => string | undefined;
}

// A month's income, expenses and net, shared by the MPGA report's and the
// Supervisor Report's income and expenses charts
export const MonthlySummaryTooltip: React.FC<MonthlySummaryTooltipProps> = ({
  label,
  month: { income, expenses, net },
  incomeName,
  formatAmount,
}) => {
  const { t } = useTranslation();

  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        p: 1,
        border: 1,
        borderColor: 'divider',
        borderRadius: 1,
      }}
    >
      <Typography
        variant="body1"
        sx={{
          fontWeight: 'bold',
        }}
      >
        {label}
      </Typography>
      <Typography variant="body1">
        {incomeName}: {formatAmount(income)}
      </Typography>
      <Typography variant="body1">
        {t('Expenses')}: {formatAmount(expenses)}
      </Typography>
      <Typography
        variant="body1"
        sx={{
          fontWeight: 'bold',
          color:
            net === 0
              ? 'inherit'
              : net > 0
                ? theme.palette.success.main
                : theme.palette.error.main,
        }}
      >
        {t('Net')}: {formatAmount(net)}
      </Typography>
    </Box>
  );
};
