import React, { useId, useMemo } from 'react';
import {
  Alert,
  Box,
  CardContent,
  CardHeader,
  FormControl,
  FormHelperText,
  FormLabel,
  Link,
  RadioGroup,
  Typography,
} from '@mui/material';
import { Trans, useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { useFormatters } from 'src/components/HrTools/Shared/useFormatters';
import { SalaryRequestPayOption } from 'src/graphql/types.generated';
import { amount } from 'src/lib/yupHelpers';
import { YesNoQuestion } from '../../../NsSalaryCalculator/Shared/YesNoQuestion';
import { PARTIAL_MINIMUM } from '../../../NsSalaryCalculator/payRules';
import { DescribedRadioOption } from '../../../Shared/DescribedRadioOption';
import { AutosaveTextField } from '../../Autosave/AutosaveTextField';
import { useSalaryCalculator } from '../../SalaryCalculatorContext/SalaryCalculatorContext';
import { StepCard } from '../../Shared/StepCard';
import { isBlockedOption, useNewStaffSpousePay } from './useNewStaffSpousePay';

export const usePayOptionText = () => {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      [SalaryRequestPayOption.Full]: {
        label: t('Full Pay'),
        description: t("Your spouse's full salary from their New Staff goal."),
      },
      [SalaryRequestPayOption.Partial]: {
        label: t('Partial Pay'),
        description: t(
          'A lower yearly salary you choose for your spouse while they raise support.',
        ),
      },
      [SalaryRequestPayOption.Delayed]: {
        label: t('Delayed Payroll'),
        description: t('Your spouse is paid $0 until HR hires them.'),
      },
    }),
    [t],
  );
};

const PartialSalaryField: React.FC<{ fullSalary: number }> = ({
  fullSalary,
}) => {
  const { t } = useTranslation();
  const { formatCurrency } = useFormatters();

  const schema = useMemo(
    () =>
      yup.object({
        spousePartialSalary: amount(t('Partial salary'), t, {
          required: true,
          min: PARTIAL_MINIMUM,
          minMessage: t('Partial salary must be at least {{amount}}', {
            amount: formatCurrency(PARTIAL_MINIMUM),
          }),
          max: fullSalary,
          maxMessage: t(
            "Partial salary cannot be more than your spouse's full salary ({{amount}})",
            { amount: formatCurrency(fullSalary) },
          ),
        }),
      }),
    [t, formatCurrency, fullSalary],
  );

  return (
    <Box maxWidth={{ sm: '50%' }}>
      <AutosaveTextField
        fieldName="spousePartialSalary"
        schema={schema}
        label={t("Spouse's partial salary")}
        required
      />
    </Box>
  );
};

const DelayedPayrollNotice: React.FC<{ setByHr: boolean }> = ({ setByHr }) => {
  const { t } = useTranslation();
  const { calculation } = useSalaryCalculator();
  const { formatCurrency } = useFormatters();
  const cap = formatCurrency(calculation?.calculations.combinedCap);

  return (
    <Alert severity="info">
      <Trans t={t}>
        Your spouse is on Delayed Payroll, so they are paid $0 until HR hires
        them. Until then, this request counts you as single, and your salary
        limit is the single limit of {{ cap }}.
      </Trans>
      {setByHr && (
        <>
          {' '}
          <Trans t={t}>
            To take your spouse off Delayed Payroll, email{' '}
            <Link href="mailto:HR@cru.org">HR@cru.org</Link>. Once HR updates
            their status, send a new Salary Calculation.
          </Trans>
        </>
      )}
    </Alert>
  );
};

interface SpousePayOptionsProps {
  payOptions: SalaryRequestPayOption[];
  choice: SalaryRequestPayOption | undefined;
  locked: boolean;
  showError: boolean;
  delayedBlocked: boolean;
  onChange: (option: SalaryRequestPayOption) => void;
  onBlur: React.FocusEventHandler;
}

const SpousePayOptions: React.FC<SpousePayOptionsProps> = ({
  payOptions,
  choice,
  locked,
  showError,
  delayedBlocked,
  onChange,
  onBlur,
}) => {
  const { t } = useTranslation();
  const optionText = usePayOptionText();
  const labelId = useId();
  const helperId = useId();

  return (
    <FormControl disabled={locked} error={showError} onBlur={onBlur}>
      <FormLabel id={labelId} sx={{ color: 'text.primary' }}>
        {t('How will your spouse be paid while they raise support?')}
      </FormLabel>
      <RadioGroup
        aria-labelledby={labelId}
        aria-describedby={showError ? helperId : undefined}
        value={choice ?? ''}
        onChange={(event) =>
          onChange(event.target.value as SalaryRequestPayOption)
        }
      >
        {payOptions.map((option) => (
          <DescribedRadioOption
            key={option}
            value={option}
            label={optionText[option].label}
            description={optionText[option].description}
            // An option's own disabled wins over the FormControl's, so pass both
            disabled={locked || isBlockedOption(option, delayedBlocked)}
          />
        ))}
      </RadioGroup>
      {showError && (
        <FormHelperText id={helperId}>
          {t('Choose how your spouse will be paid.')}
        </FormHelperText>
      )}
      {delayedBlocked && (
        <Typography variant="body2" color="text.secondary" mt={1}>
          {t('Delayed Payroll is only for someone Cru has never hired.')}
        </Typography>
      )}
    </FormControl>
  );
};

/** The senior's choices for a spouse joining staff: their pay, a partial amount and whether Cru hired them */
export const NewStaffSpousePay: React.FC = () => {
  const { t } = useTranslation();
  const {
    newStaffSpouse,
    editing,
    setByHr,
    previouslyHiredRequired,
    previouslyHired,
    delayedBlocked,
    choice,
    locked,
    showPayError,
    showPreviouslyHiredError,
    save,
    handlePreviouslyHired,
    handlePayBlur,
    handlePreviouslyHiredBlur,
  } = useNewStaffSpousePay();

  if (!newStaffSpouse) {
    return null;
  }

  return (
    <StepCard>
      <CardHeader title={t("Your Spouse's Pay")} />
      <CardContent>
        {previouslyHiredRequired && (
          <YesNoQuestion
            question={t('Has Cru hired your spouse before?')}
            value={previouslyHired}
            onChange={handlePreviouslyHired}
            onBlur={handlePreviouslyHiredBlur}
            disabled={!editing}
            errorText={
              showPreviouslyHiredError
                ? t('Answer whether Cru has hired your spouse before.')
                : undefined
            }
          />
        )}

        <SpousePayOptions
          payOptions={newStaffSpouse.payOptions}
          choice={choice}
          locked={locked}
          showError={showPayError}
          delayedBlocked={delayedBlocked}
          onChange={(option) => save({ spousePayOption: option })}
          onBlur={handlePayBlur}
        />

        {choice === SalaryRequestPayOption.Partial && (
          <PartialSalaryField fullSalary={newStaffSpouse.fullSalary} />
        )}

        {newStaffSpouse.delayedPayroll && (
          <DelayedPayrollNotice setByHr={setByHr} />
        )}
      </CardContent>
    </StepCard>
  );
};
