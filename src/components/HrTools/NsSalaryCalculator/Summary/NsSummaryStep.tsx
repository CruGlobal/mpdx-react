import { useRouter } from 'next/router';
import React, { useEffect } from 'react';
import {
  CardContent,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { TFunction } from 'i18next';
import { DateTime } from 'luxon';
import { useTranslation } from 'react-i18next';
import { SimpleScreenOnly } from 'src/components/Reports/styledComponents';
import { SalaryRequestPayOption } from 'src/graphql/types.generated';
import { useLocale } from 'src/hooks/useLocale';
import { currencyFormat, dateFormat } from 'src/lib/intlFormat';
import {
  DateOption,
  useEffectiveDateOptions,
} from '../../SalaryCalculator/EffectiveDateStep/useEffectiveDateOptions';
import { StepCard } from '../../SalaryCalculator/Shared/StepCard';
import { NsCalculationFieldsFragment } from '../NsSalaryCalculation.generated';
import {
  NsSalaryRequest,
  useNsSalaryCalculator,
} from '../NsSalaryCalculatorContext';
import { useNsPeople } from '../SalaryLines/NsLinesTable';
import { allowedChoice, needsEffectiveDate } from '../payRules';
import { NsContactInfoForm } from './NsContactInfoForm';

interface SummaryPerson {
  key: string;
  name: string;
  calculations: NsCalculationFieldsFragment;
  previouslyHired: boolean | null | undefined;
  /** The person's own choice, or undefined when there is none or it is no longer allowed */
  payOption: SalaryRequestPayOption | undefined;
  partialSalary: number | null | undefined;
}

const EMPTY = '—';

/** The people joining staff in this request, named as on the earlier steps */
const useSummaryPeople = (): SummaryPerson[] => {
  const { request } = useNsSalaryCalculator();
  const people = useNsPeople();
  return people.map((person) => ({
    key: person.key,
    name: person.firstName,
    calculations: person.calculations,
    previouslyHired: person.previouslyHired,
    payOption: allowedChoice(person),
    partialSalary: person.isSpouse
      ? request?.spousePartialSalary
      : request?.partialSalary,
  }));
};

const payOptionLabel = (
  payOption: SalaryRequestPayOption | null | undefined,
  t: TFunction,
): string => {
  switch (payOption) {
    case SalaryRequestPayOption.Full:
      return t('Full Pay');
    case SalaryRequestPayOption.Partial:
      return t('Partial Pay');
    case SalaryRequestPayOption.Delayed:
      return t('Delayed Payroll');
    default:
      return EMPTY;
  }
};

const previouslyHiredLabel = (
  previouslyHired: boolean | null | undefined,
  t: TFunction,
): string => {
  if (previouslyHired === null || previouslyHired === undefined) {
    return EMPTY;
  }
  return previouslyHired ? t('Yes') : t('No');
};

/** The pay start date as the picker shows it (the payroll process date) */
const payStartDateLabel = (
  request: NsSalaryRequest,
  dateOptions: DateOption[] | null,
  locale: string,
  t: TFunction,
): React.ReactNode => {
  if (!needsEffectiveDate(request)) {
    return t('None, Delayed Payroll');
  }
  if (!request.effectiveDate) {
    return EMPTY;
  }
  if (!dateOptions) {
    // Wait for the payroll dates so the start date never shows in place of the process date
    return <Skeleton width={100} sx={{ display: 'inline-block' }} />;
  }
  const option = dateOptions.find(
    ({ value }) => value === request.effectiveDate,
  );
  // A date no longer in the upcoming payroll list falls back to the saved start date
  return (
    option?.label ?? dateFormat(DateTime.fromISO(request.effectiveDate), locale)
  );
};

/** Opens the print dialog for `?print=true`, then drops the param so a reload doesn't print */
const usePrintOnLoad = (ready: boolean) => {
  const router = useRouter();
  const { print } = router.query;

  useEffect(() => {
    if (print !== 'true' || !ready) {
      return;
    }
    window.print();
    const nextQuery = { ...router.query };
    delete nextQuery.print;
    router.replace({ pathname: router.pathname, query: nextQuery }, undefined, {
      shallow: true,
    });
  }, [print, ready]);
};

const useMoneyFormatters = () => {
  const locale = useLocale();
  return {
    // Cents only when the amount has cents, as the person typed it
    formatAmount: (value: number | null | undefined) =>
      value === null || value === undefined
        ? EMPTY
        : currencyFormat(value, 'USD', locale),
    // Gross salaries show in whole dollars, like the salary lines
    formatGross: (value: number | null | undefined) =>
      value === null || value === undefined
        ? EMPTY
        : currencyFormat(value, 'USD', locale, { fractionDigits: 0 }),
  };
};

interface RowProps {
  label: string;
  people: SummaryPerson[];
  /** Keep currency amounts on one line; text values wrap so they fit on phones */
  noWrap?: boolean;
}

const valueCellSx = (noWrap: boolean | undefined) =>
  noWrap ? { whiteSpace: 'nowrap' as const } : undefined;

/** A row with one value for the whole request, spanning every person's column */
const RequestRow: React.FC<RowProps & { value: React.ReactNode }> = ({
  label,
  people,
  value,
  noWrap,
}) => (
  <TableRow>
    <TableCell component="th" scope="row">
      {label}
    </TableCell>
    <TableCell
      align="right"
      colSpan={Math.max(people.length, 1)}
      sx={valueCellSx(noWrap)}
    >
      {value}
    </TableCell>
  </TableRow>
);

/** A row with one value per joining person */
const PersonRow: React.FC<
  Omit<RowProps, 'noWrap'> & {
    value: (person: SummaryPerson) => string;
    /** Keep this person's currency amount on one line */
    noWrap?: (person: SummaryPerson) => boolean;
  }
> = ({ label, people, value, noWrap }) => (
  <TableRow>
    <TableCell component="th" scope="row">
      {label}
    </TableCell>
    {people.map((person) => (
      <TableCell
        key={person.key}
        align="right"
        sx={valueCellSx(noWrap?.(person))}
      >
        {value(person)}
      </TableCell>
    ))}
  </TableRow>
);

const isPartial = (person: SummaryPerson): boolean =>
  person.payOption === SalaryRequestPayOption.Partial;

const isDelayed = (person: SummaryPerson): boolean =>
  person.payOption === SalaryRequestPayOption.Delayed;

const SummaryTableHead: React.FC<{ people: SummaryPerson[] }> = ({
  people,
}) => {
  const { t } = useTranslation();
  return (
    <TableHead>
      <TableRow>
        <TableCell scope="col">{t('Category')}</TableCell>
        {people.map((person) => (
          <TableCell key={person.key} scope="col" align="right">
            {person.name}
          </TableCell>
        ))}
      </TableRow>
    </TableHead>
  );
};

interface NsSummaryCardProps {
  dateOptions: DateOption[] | null;
}

const NsSummaryCard: React.FC<NsSummaryCardProps> = ({ dateOptions }) => {
  const { t } = useTranslation();
  const locale = useLocale();
  const { request } = useNsSalaryCalculator();
  const people = useSummaryPeople();
  const { formatAmount, formatGross } = useMoneyFormatters();

  if (!request) {
    return null;
  }

  return (
    <StepCard>
      <CardContent>
        <Table>
          <SummaryTableHead people={people} />
          <TableBody>
            <PersonRow
              label={
                request.spouseNewStaffCalculations
                  ? t(
                      'Has Cru ever hired each of you before, for example as an intern or part-time field staff?',
                    )
                  : t(
                      'Has Cru ever hired you before, for example as an intern or part-time field staff?',
                    )
              }
              people={people}
              value={(person) =>
                previouslyHiredLabel(person.previouslyHired, t)
              }
            />
            <PersonRow
              label={t('Pay choice')}
              people={people}
              value={(person) => payOptionLabel(person.payOption, t)}
            />
            {people.some(isPartial) && (
              <PersonRow
                label={t('Partial salary (line 16)')}
                people={people}
                noWrap={isPartial}
                value={(person) =>
                  isPartial(person) ? formatAmount(person.partialSalary) : EMPTY
                }
              />
            )}
            <RequestRow
              label={t('Pay start date')}
              people={people}
              value={payStartDateLabel(request, dateOptions, locale, t)}
            />
            <PersonRow
              label={t('Yearly gross salary to be sent')}
              people={people}
              noWrap={(person) => !isDelayed(person)}
              value={(person) =>
                isDelayed(person)
                  ? t('No pay until you are fully hired')
                  : formatGross(person.calculations.requestedGross)
              }
            />
          </TableBody>
        </Table>
      </CardContent>
    </StepCard>
  );
};

interface NsSummaryStepProps {
  /** Show the summary without inputs, as on the Receipt step */
  readOnly?: boolean;
}

export const NsSummaryStep: React.FC<NsSummaryStepProps> = ({ readOnly }) => {
  const { t } = useTranslation();
  const { editing, loading } = useNsSalaryCalculator();
  const dateOptions = useEffectiveDateOptions();
  // Wait for the payroll dates too, so the printed pay start date matches the picker
  usePrintOnLoad(!loading && dateOptions !== null);

  return (
    <Stack gap={4} sx={{ '@media print': { gap: 2 } }}>
      <Typography variant="h4">{t('Summary')}</Typography>
      {editing && !readOnly && (
        <SimpleScreenOnly>
          <Typography>
            {t(
              'Please review your New Staff Salary Request below. To change an answer, go back to its step in the menu to the left.',
            )}
          </Typography>
        </SimpleScreenOnly>
      )}
      <NsSummaryCard dateOptions={dateOptions} />
      <NsContactInfoForm readOnly={readOnly} />
    </Stack>
  );
};
