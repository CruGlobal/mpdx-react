import React, { useId, useMemo } from 'react';
import {
  Alert,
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
  useNsSalaryCalculator,
} from '../NsSalaryCalculatorContext';
import {
  NsLineRow,
  NsLinesTable,
  useNsLineFormatters,
  useSecaRate,
} from '../SalaryLines/NsLinesTable';
import { useRadioValidity } from '../Shared/YesNoQuestion';
import {
  allowedPayOptions,
  hasZeroSalary,
  needsEffectiveDate,
} from '../payRules';
import { PartialSalaryFields } from './PartialSalaryFields';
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

/** Delayed Payroll has no pay start date, so picking it clears a saved one in the same save */
const payOptionAttributes = (
  payOption: SalaryRequestPayOption,
): NsSalaryAttributes =>
  payOption === SalaryRequestPayOption.Delayed
    ? { payOption, effectiveDate: null }
    : { payOption };

const PayOptionChoice: React.FC = () => {
  const { t } = useTranslation();
  const { request, editing } = useNsSalaryCalculator();
  const saveField = useNsSaveField();
  const optionText = usePayOptionText();
  const labelId = useId();

  const options = allowedPayOptions(request?.previouslyHired);
  const payOption = request?.payOption ?? null;
  useRadioValidity('payOption', !!payOption && options.includes(payOption));

  const handleChange = (value: string) => {
    // The global error link shows a failed save
    saveField(payOptionAttributes(value as SalaryRequestPayOption)).catch(
      () => {},
    );
  };

  return (
    <FormControl disabled={!editing}>
      <FormLabel id={labelId} sx={{ color: 'text.primary' }}>
        {t('How do you want to be paid while you raise support?')}
      </FormLabel>
      <RadioGroup
        aria-labelledby={labelId}
        value={payOption ?? ''}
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
      {request?.previouslyHired && (
        <Typography variant="body2" color="text.secondary" mt={1}>
          {t(
            'Only staff who have never been hired by Cru can choose Delayed Payroll.',
          )}
        </Typography>
      )}
    </FormControl>
  );
};

/** Full Pay: the yearly gross that will be sent for each person (line 15) */
const FullPayGross: React.FC = () => {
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

  return <NsLinesTable rows={rows} title={t('Yearly gross salary')} />;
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

const PartialPay: React.FC = () => {
  const { t } = useTranslation();
  const rows = usePartialRows();

  return (
    <>
      <PartialSalaryFields />
      <NsLinesTable rows={rows} title={t('Partial salary')} />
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

const ZeroSalaryAlert: React.FC = () => {
  const { t } = useTranslation();
  const { request } = useNsSalaryCalculator();

  if (!hasZeroSalary(request)) {
    return null;
  }
  return (
    <Alert severity="error">
      {t('Salary cannot be $0 unless you choose Delayed Payroll.')}
    </Alert>
  );
};

const PayOptionDetails: React.FC = () => {
  const { request } = useNsSalaryCalculator();
  // A choice that is no longer allowed shows nothing until a new one is picked
  const payOption = allowedPayOptions(request?.previouslyHired).find(
    (option) => option === request?.payOption,
  );

  return (
    <>
      <ZeroSalaryAlert />
      {payOption === SalaryRequestPayOption.Full && <FullPayGross />}
      {payOption === SalaryRequestPayOption.Partial && <PartialPay />}
      {payOption === SalaryRequestPayOption.Delayed && <DelayedPayroll />}
      {payOption && needsEffectiveDate(payOption) && <PayStartDateField />}
    </>
  );
};

export const NsPayStep: React.FC = () => {
  const { t } = useTranslation();

  return (
    <Stack gap={3}>
      <Typography variant="h4">{t('Pay While Raising Support')}</Typography>
      <PayOptionChoice />
      <PayOptionDetails />
    </Stack>
  );
};
