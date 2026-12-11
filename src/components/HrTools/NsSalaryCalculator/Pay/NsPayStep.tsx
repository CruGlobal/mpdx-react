import React, { useId, useMemo } from 'react';
import {
  Alert,
  Box,
  Divider,
  FormControl,
  FormLabel,
  RadioGroup,
  Stack,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { SalaryRequestPayOption } from 'src/graphql/types.generated';
import { DescribedRadioOption } from '../../Shared/DescribedRadioOption';
import { useNsSaveField } from '../Autosave/useNsSaveField';
import {
  NsSalaryAttributes,
  NsSalaryRequest,
  useNsSalaryCalculator,
} from '../NsSalaryCalculatorContext';
import {
  NsLineRow,
  NsLinesTable,
  NsPerson,
  useNsLineFormatters,
  useNsPeople,
  useSecaRate,
} from '../SalaryLines/NsLinesTable';
import { useRadioValidity } from '../Shared/YesNoQuestion';
import {
  allowedChoice,
  allowedPayOptions,
  needsEffectiveDate,
  personHasZeroSalary,
} from '../payRules';
import { PartialSalaryField } from './PartialSalaryField';
import { PayStartDateField } from './PayStartDateField';

const usePayOptionText = () => {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      [SalaryRequestPayOption.Full]: {
        label: t('Full Pay'),
        description: t('Your full gross salary (line 15).'),
      },
      [SalaryRequestPayOption.Partial]: {
        label: t('Partial Pay'),
        description: t(
          'A smaller yearly salary you choose until you report (line 16).',
        ),
      },
      [SalaryRequestPayOption.Delayed]: {
        label: t('Delayed Payroll'),
        description: t('No paycheck until you are fully hired.'),
      },
    }),
    [t],
  );
};

/** The person's own pay choice field: a joining spouse saves theirs as spousePayOption */
const payOptionField = (person: NsPerson) =>
  person.isSpouse ? 'spousePayOption' : 'payOption';

/**
 * Delayed Payroll has no pay start date, so the choice that makes everyone Delayed clears a saved
 * date in the same save. One Delayed person next to a paid one still needs the date.
 */
const payOptionAttributes = (
  person: NsPerson,
  payOption: SalaryRequestPayOption,
  request: NsSalaryRequest | null,
): NsSalaryAttributes => {
  const attributes: NsSalaryAttributes = person.isSpouse
    ? { spousePayOption: payOption }
    : { payOption };
  const after = request && { ...request, ...attributes };
  return needsEffectiveDate(after)
    ? attributes
    : { ...attributes, effectiveDate: null };
};

const usePayQuestion = (person: NsPerson): string => {
  const { t } = useTranslation();
  if (!person.isSpouse) {
    return t('How do you want to be paid while you raise support?');
  }
  // HCM may not have the spouse's record yet
  if (!person.firstName) {
    return t('How does your spouse want to be paid while you raise support?');
  }
  return t('How does {{name}} want to be paid while you raise support?', {
    name: person.firstName,
  });
};

const PayOptionChoice: React.FC<{ person: NsPerson }> = ({ person }) => {
  const { t } = useTranslation();
  const { request, editing } = useNsSalaryCalculator();
  const saveField = useNsSaveField();
  const optionText = usePayOptionText();
  const labelId = useId();
  const question = usePayQuestion(person);

  const options = allowedPayOptions(person.previouslyHired);
  useRadioValidity(payOptionField(person), !!allowedChoice(person));

  const handleChange = (value: string) => {
    // The global error link shows a failed save
    saveField(
      payOptionAttributes(person, value as SalaryRequestPayOption, request),
    ).catch(() => {});
  };

  return (
    <FormControl disabled={!editing}>
      <FormLabel id={labelId} sx={{ color: 'text.primary' }}>
        {question}
      </FormLabel>
      <RadioGroup
        aria-labelledby={labelId}
        value={person.payOption ?? ''}
        onChange={(event) => handleChange(event.target.value)}
      >
        {options.map((option) => (
          <DescribedRadioOption
            key={option}
            value={option}
            label={optionText[option].label}
            description={optionText[option].description}
          />
        ))}
      </RadioGroup>
      {person.previouslyHired && (
        <Typography variant="body2" color="text.secondary" mt={1}>
          {t(
            'Only staff who have never been hired by Cru can choose Delayed Payroll.',
          )}
        </Typography>
      )}
    </FormControl>
  );
};

/** Full Pay: the yearly gross that will be sent for the person (line 15) */
const FullPayGross: React.FC<{ person: NsPerson }> = ({ person }) => {
  const { t } = useTranslation();
  const { money } = useNsLineFormatters();
  const rows: NsLineRow[] = useMemo(
    () => [
      {
        label: t('Yearly gross salary to be sent'),
        value: (calc) => money(calc.requestedGross),
      },
    ],
    [t, money],
  );

  return (
    <NsLinesTable
      rows={rows}
      person={person}
      title={t("{{name}}'s yearly gross salary", { name: person.firstName })}
    />
  );
};

/** Partial Pay: lines 16-20, filled in by the server once a partial salary is saved */
const usePartialRows = (): NsLineRow[] => {
  const { t } = useTranslation();
  const { money, percent } = useNsLineFormatters();
  const secaRate = useSecaRate();

  return useMemo(
    () => [
      {
        line: '16',
        label: t('Temporary Reduced Requested Salary'),
        value: (calc) => money(calc.tempSalary),
      },
      {
        line: '17',
        label: t('SECA, Line 16 x {{rate}}', { rate: secaRate }),
        value: (calc) => money(calc.tempSeca),
      },
      {
        line: '18',
        label: t('Subtotal Lines 16 + 17'),
        value: (calc) => money(calc.tempWithSeca),
      },
      {
        line: '19',
        label: t('403(b) Contribution'),
        value: (calc) => percent(calc.percentage403b),
      },
      {
        line: '20',
        label: t('Temp Gross Annual Salary'),
        value: (calc) => money(calc.tempGross),
      },
    ],
    [t, money, percent, secaRate],
  );
};

const PartialPay: React.FC<{ person: NsPerson }> = ({ person }) => {
  const { t } = useTranslation();
  const rows = usePartialRows();

  return (
    <>
      <Box maxWidth={{ sm: '50%' }}>
        <PartialSalaryField person={person} />
      </Box>
      <NsLinesTable
        rows={rows}
        person={person}
        title={t("{{name}}'s partial salary", { name: person.firstName })}
      />
    </>
  );
};

const DelayedPayroll: React.FC = () => {
  const { t } = useTranslation();

  return (
    <>
      <Alert severity="info">
        {t(
          "Only staff who have never been hired by Cru can choose Delayed Payroll. It means you are not fully hired yet, so you won't receive a paycheck or Cru benefits, and you must show proof of health coverage from another source.",
        )}
      </Alert>
      <Stack>
        <Typography variant="body2" color="text.secondary">
          {t('Yearly gross salary to be sent')}
        </Typography>
        <Typography fontWeight="bold">
          {t('No pay until you are fully hired')}
        </Typography>
      </Stack>
    </>
  );
};

const ZeroSalaryAlert: React.FC<{ person: NsPerson }> = ({ person }) => {
  const { t } = useTranslation();

  if (!personHasZeroSalary(person)) {
    return null;
  }
  return (
    <Alert severity="error">
      {t('Salary cannot be $0 unless you choose Delayed Payroll.')}
    </Alert>
  );
};

/** One person's pay choice and what it sends. A choice no longer allowed shows nothing. */
const PersonPaySection: React.FC<{ person: NsPerson }> = ({ person }) => {
  const payOption = allowedChoice(person);

  return (
    <Stack component="section" aria-label={person.firstName} gap={3}>
      <PayOptionChoice person={person} />
      <ZeroSalaryAlert person={person} />
      {payOption === SalaryRequestPayOption.Full && (
        <FullPayGross person={person} />
      )}
      {payOption === SalaryRequestPayOption.Partial && (
        <PartialPay person={person} />
      )}
      {payOption === SalaryRequestPayOption.Delayed && <DelayedPayroll />}
    </Stack>
  );
};

/** Full or Partial Pay, which needs the request's pay start date */
const isPaidChoice = (person: NsPerson): boolean => {
  const payOption = allowedChoice(person);
  return !!payOption && payOption !== SalaryRequestPayOption.Delayed;
};

export const NsPayStep: React.FC = () => {
  const { t } = useTranslation();
  const people = useNsPeople();

  return (
    <Stack gap={3}>
      <Typography variant="h4">{t('Pay While Raising Support')}</Typography>
      <Stack gap={3} divider={<Divider />}>
        {people.map((person) => (
          <PersonPaySection key={person.key} person={person} />
        ))}
      </Stack>
      {people.some(isPaidChoice) && <PayStartDateField />}
    </Stack>
  );
};
