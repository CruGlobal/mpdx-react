import React, { useMemo } from 'react';
import { Alert, Stack, Typography } from '@mui/material';
import { TFunction, useTranslation } from 'react-i18next';
import { useNsSalaryCalculator } from '../NsSalaryCalculatorContext';
import {
  NsLineRow,
  NsLinesTable,
  useNsLineFormatters,
  useSecaRate,
} from './NsLinesTable';

type Formatters = ReturnType<typeof useNsLineFormatters>;

interface RowContext extends Formatters {
  t: TFunction;
  secaRate: string;
  /** The unnumbered row under line 4: the location and its multiplier */
  locationLabel: string;
}

/** Step 1 of the paper form: lines 1-10, the Maximum Allowable Salary */
const capRows = ({
  t,
  money,
  percent,
  multiplier,
  secaRate,
  locationLabel,
}: RowContext): NsLineRow[] => [
  {
    line: '1',
    label: t('Annual Base (taxes deducted from this amt)'),
    value: (calc) => money(calc.annualBase),
  },
  {
    line: '2',
    label: t('Additional Salary'),
    value: (calc) => multiplier(1 + calc.multiplierIncrement),
  },
  {
    label: t('Base x Individual Multiplier'),
    value: (calc) => money(calc.additionalSalary),
  },
  {
    line: '3',
    label: t('Subtotal Line 1 + Line 2'),
    value: (calc) => money(calc.baseSubtotal),
  },
  { line: '4', label: t('Geographic Adjustment') },
  { label: locationLabel, value: (calc) => money(calc.geographicAdjustment) },
  {
    line: '5',
    label: t('Tenure (senior staff only)'),
    value: (calc) => money(calc.tenureAdjustment),
  },
  {
    line: '6',
    label: t('Subtotal Lines 3 + 4 + 5'),
    value: (calc) => money(calc.capSubtotal),
  },
  {
    line: '7',
    label: t('SECA, other taxes, Line 6 x {{rate}}', { rate: secaRate }),
    value: (calc) => money(calc.capSeca),
  },
  {
    line: '8',
    label: t('Subtotal Line 6 + Line 7'),
    value: (calc) => money(calc.capWithSeca),
  },
  {
    line: '9',
    label: t('403(b) Contribution'),
    value: (calc) => percent(calc.capPercentage403b),
  },
  {
    line: '10',
    label: t('Maximum Allowable Salary (CAP)'),
    note: t('Salary + SECA + 403(b)'),
    value: (calc) => money(calc.maximumAllowableSalary),
  },
];

/** Step 2 of the paper form: lines 11-15 and the Salary Cap */
const salaryRows = ({
  t,
  money,
  percent,
  secaRate,
}: RowContext): NsLineRow[] => [
  {
    line: '11',
    label: t('Salary (before SECA/403(b)/taxes)'),
    note: t('Cannot be greater than Line 6'),
    value: (calc) => money(calc.salary),
  },
  {
    line: '12',
    label: t('SECA, other taxes, Line 11 x {{rate}}', { rate: secaRate }),
    value: (calc) => money(calc.seca),
  },
  {
    line: '13',
    label: t('Subtotal Line 11 + Line 12'),
    value: (calc) => money(calc.salaryWithSeca),
  },
  {
    line: '14',
    label: t('403(b) Contribution'),
    value: (calc) => percent(calc.percentage403b),
  },
  {
    line: '15',
    label: t('Gross Salary Line 13 / (1 - Line 14)'),
    value: (calc) => money(calc.grossSalary),
  },
  {
    label: t('Salary Cap (lesser of Line 15 or Line 10)'),
    value: (calc) => money(calc.salaryCap),
  },
];

/** The location and its multiplier, or just the multiplier when the goal has no location */
const useLocationLabel = (): string => {
  const { t } = useTranslation();
  const { request } = useNsSalaryCalculator();
  const { multiplier } = useNsLineFormatters();
  const location = request?.location;
  const geographicMultiplier = multiplier(
    request?.newStaffCalculations?.geographicMultiplier,
  );

  return location
    ? t('{{location}} ({{multiplier}})', {
        location,
        multiplier: geographicMultiplier,
      })
    : geographicMultiplier;
};

/** Lines 1-15 and the Salary Cap, labeled like the paper New Staff Salary Calculation Form */
const useSalaryRows = (): NsLineRow[] => {
  const { t } = useTranslation();
  const formatters = useNsLineFormatters();
  const secaRate = useSecaRate();
  const locationLabel = useLocationLabel();

  return useMemo(() => {
    const context = { t, ...formatters, secaRate, locationLabel };
    return [...capRows(context), ...salaryRows(context)];
  }, [t, formatters, secaRate, locationLabel]);
};

export const NsSalaryLinesStep: React.FC = () => {
  const { t } = useTranslation();
  const rows = useSalaryRows();

  return (
    <Stack gap={3}>
      <Typography variant="h4">{t('Salary Calculation')}</Typography>
      <Alert severity="info">
        {t(
          'These numbers come from your New Staff goal. If one is wrong, ask your MPD coach to change your goal.',
        )}
      </Alert>
      <NsLinesTable rows={rows} title={t('Salary Calculation')} />
    </Stack>
  );
};
