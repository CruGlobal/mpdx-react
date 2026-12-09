import React, { useMemo } from 'react';
import {
  Box,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  useTheme,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useLocale } from 'src/hooks/useLocale';
import {
  currencyFormat,
  numberFormat,
  percentageFormat,
} from 'src/lib/intlFormat';
import { StepCard } from '../../SalaryCalculator/Shared/StepCard';
import { NsCalculationFieldsFragment } from '../NsSalaryCalculation.generated';
import { useNsSalaryCalculator } from '../NsSalaryCalculatorContext';

/** Shown for a line that has no value yet, like lines 17-20 before a partial salary is saved */
export const EMPTY_VALUE = '—';

export interface NsPerson {
  key: 'user' | 'spouse';
  firstName: string;
  isSpouse: boolean;
  calculations: NsCalculationFieldsFragment;
}

/**
 * The people joining staff in this request: the signed-in person, then a joining spouse. A senior
 * staff spouse has no new staff calculations, so they are left out.
 */
export const useNsPeople = (): NsPerson[] => {
  const { request, user, spouse } = useNsSalaryCalculator();

  return useMemo(() => {
    const people: NsPerson[] = [];
    if (request?.newStaffCalculations) {
      people.push({
        key: 'user',
        firstName:
          user?.staffInfo.preferredName || user?.staffInfo.firstName || '',
        isSpouse: false,
        calculations: request.newStaffCalculations,
      });
    }
    if (request?.spouseNewStaffCalculations) {
      people.push({
        key: 'spouse',
        firstName:
          spouse?.staffInfo.preferredName || spouse?.staffInfo.firstName || '',
        isSpouse: true,
        calculations: request.spouseNewStaffCalculations,
      });
    }
    return people;
  }, [request, user, spouse]);
};

type MaybeNumber = number | null | undefined;

/** Line formatting: whole dollars for money, whole percent for rates */
export const useNsLineFormatters = () => {
  const locale = useLocale();

  return useMemo(() => {
    const ifPresent =
      (format: (value: number) => string) =>
      (value: MaybeNumber): string =>
        value === null || value === undefined ? EMPTY_VALUE : format(value);

    return {
      money: ifPresent((value) =>
        currencyFormat(value, 'USD', locale, { fractionDigits: 0 }),
      ),
      percent: ifPresent((value) =>
        percentageFormat(value, locale, { fractionDigits: 0 }),
      ),
      multiplier: ifPresent((value) =>
        numberFormat(value, locale, { maximumFractionDigits: 2 }),
      ),
    };
  }, [locale]);
};

/** The SECA rate for the line labels (lines 7, 12 and 17), as a whole percent */
export const useSecaRate = (): string => {
  const people = useNsPeople();
  const { percent } = useNsLineFormatters();
  return percent(people[0]?.calculations.secaFraction);
};

export interface NsLineRow {
  /** The paper form's line number; left out for the form's unnumbered rows */
  line?: string;
  label: string;
  /** A second line of smaller text under the label */
  note?: string;
  /** The cell text for one person; left out for a row with no amounts */
  value?: (calculations: NsCalculationFieldsFragment) => string;
}

const LineLabel: React.FC<{ row: NsLineRow }> = ({ row }) => (
  <>
    {row.line && (
      <Box component="span" fontWeight="bold">
        {row.line}
      </Box>
    )}
    {row.line && ' '}
    {row.label}
    {row.note && (
      <Typography
        variant="body2"
        color="text.secondary"
        component="span"
        display="block"
      >
        {row.note}
      </Typography>
    )}
  </>
);

const amountCellSx = { textAlign: 'right', whiteSpace: 'nowrap' } as const;

interface NsLinesTableProps {
  rows: NsLineRow[];
  /** An accessible name for the table */
  title: string;
}

/** Salary form lines with one amount column per joining person. Nothing here can be edited. */
export const NsLinesTable: React.FC<NsLinesTableProps> = ({ rows, title }) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const people = useNsPeople();

  return (
    <StepCard
      sx={{
        '.MuiTableCell-root': {
          [theme.breakpoints.down('sm')]: {
            paddingInline: theme.spacing(1),
          },
        },
      }}
    >
      <CardContent>
        <Table aria-label={title}>
          <TableHead>
            <TableRow>
              <TableCell scope="col">{t('Line')}</TableCell>
              {people.map((person) => (
                <TableCell key={person.key} scope="col" sx={amountCellSx}>
                  {person.firstName}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody sx={{ 'tr:last-child td': { borderBottom: 'none' } }}>
            {rows.map((row) => (
              <TableRow key={`${row.line ?? ''}-${row.label}`}>
                <TableCell sx={{ overflowWrap: 'anywhere' }}>
                  <LineLabel row={row} />
                </TableCell>
                {people.map((person) => (
                  <TableCell key={person.key} sx={amountCellSx}>
                    {row.value?.(person.calculations) ?? ''}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </StepCard>
  );
};
