import React, { useMemo } from 'react';
import { Box, SxProps, Theme, Typography } from '@mui/material';
import { visuallyHidden } from '@mui/utils';
import { useFormikContext } from 'formik';
import { useTranslation } from 'react-i18next';
import { isUsGeographicLocation } from 'src/hooks/isUsGeographicLocation';
import { useGoalCalculatorConstants } from 'src/hooks/useGoalCalculatorConstants';
import { useFormatters } from '../../../Shared/useFormatters';
import { GoalSettingsNumberField } from '../Fields/GoalSettingsNumberField';
import { GoalSettingsSelect, SelectOption } from '../Fields/GoalSettingsSelect';
import { ColumnHeaderRow, FieldRow, Section } from '../GoalSettingsLayout';
import { useGoalSettingsPreview } from '../GoalSettingsPreviewContext';
import { GoalSettingsFormValues } from '../goalSettingsFormValues';
import { GoalSettingsSectionProps } from '../goalSettingsSectionProps';

interface CalculatedAmountProps {
  label: string;
  amount: number;
  calculating: boolean;
}

const CalculatedAmount: React.FC<CalculatedAmountProps> = ({
  label,
  amount,
  calculating,
}) => {
  const { formatCurrency } = useFormatters();

  return (
    <Typography
      variant="body1"
      aria-busy={calculating}
      sx={{ opacity: calculating ? 0.56 : 1 }}
    >
      <Box component="span" sx={visuallyHidden as SxProps<Theme>}>
        {label}
      </Box>
      {formatCurrency(amount)}
    </Typography>
  );
};

/** Line 17. Scenario goals have no account list, so no calculated amount and no row. */
const SolidMonthlySupportRow: React.FC<{ calculated?: number | null }> = ({
  calculated,
}) => {
  const { t } = useTranslation();
  const { formatCurrency } = useFormatters();

  if (typeof calculated !== 'number') {
    return null;
  }
  return (
    <FieldRow
      label={t('Solid Monthly Support')}
      helperText={t(
        'Line 17. Leave blank to use the amount from the 14 Month Report: {{amount}}',
        { amount: formatCurrency(calculated) },
      )}
    >
      <GoalSettingsNumberField
        name="solidMonthlySupport"
        label={t('Solid Monthly Support')}
        adornment="currency"
      />
    </FieldRow>
  );
};

// Household-level amounts, so the fields carry no person name
const HouseholdTransferRows: React.FC = () => {
  const { t } = useTranslation();
  const seniorStaffOnly = t('Senior Staff Only');

  return (
    <>
      <FieldRow
        label={t('Staff Conference Transfer')}
        helperText={seniorStaffOnly}
      >
        <GoalSettingsNumberField
          name="staffConferenceTransfer"
          label={t('Staff Conference Transfer')}
          adornment="currency"
        />
      </FieldRow>

      <FieldRow label={t('Account Transfers')} helperText={seniorStaffOnly}>
        <GoalSettingsNumberField
          name="accountTransfers"
          label={t('Account Transfers')}
          adornment="currency"
        />
      </FieldRow>
    </>
  );
};

export const FinancialInformationSection: React.FC<
  GoalSettingsSectionProps
> = ({
  hasSpouse,
  seniorStaff,
  calculations,
  primaryName,
  spouseName,
  visibleHeaders,
  sharedHeader,
}) => {
  const { t } = useTranslation();
  const seniorStaffOnly = t('Senior Staff Only');

  const preview = useGoalSettingsPreview();
  const { contributing403bAmount, spouseContributing403bAmount } =
    preview?.previewCalculations ?? calculations;

  const calculating = preview?.calculating ?? false;

  const {
    values: { calculationsYear },
  } = useFormikContext<GoalSettingsFormValues>();
  // Keep the geographic constants on the same year the goal is calculated with
  const { goalGeographicConstantMap } = useGoalCalculatorConstants(
    calculationsYear ? Number(calculationsYear) : null,
  );

  const geographicLocationOptions = useMemo<SelectOption[]>(
    () =>
      // New staff goals are for US assignments only
      Array.from(goalGeographicConstantMap.keys())
        .filter(isUsGeographicLocation)
        .map((location) => ({ value: location, label: location })),
    [goalGeographicConstantMap],
  );

  return (
    <Section title={t('Financial Information')}>
      <ColumnHeaderRow columns={visibleHeaders} />

      <FieldRow
        label={t('Annual Requested Salary')}
        helperText={t('Leave blank to use the default salary.')}
      >
        <GoalSettingsNumberField
          name="annualRequestedSalary"
          label={t('Annual Requested Salary')}
          personName={primaryName}
          adornment="currency"
        />
        {hasSpouse && (
          <GoalSettingsNumberField
            name="spouseRequestedAnnualSalary"
            label={t('Annual Requested Salary')}
            personName={spouseName}
            adornment="currency"
          />
        )}
      </FieldRow>

      <FieldRow label={t('403(b) Contribution')}>
        <GoalSettingsNumberField
          name="contribution403bPercentage"
          label={t('403(b) Contribution')}
          personName={primaryName}
          adornment="percentage"
        />
        {hasSpouse && (
          <GoalSettingsNumberField
            name="spouseContribution403bPercentage"
            label={t('403(b) Contribution')}
            personName={spouseName}
            adornment="percentage"
          />
        )}
      </FieldRow>

      <FieldRow
        label={t('403(b) Amount')}
        helperText={t('Calculated monthly amount')}
      >
        <CalculatedAmount
          label={t('403(b) Amount — {{name}}', { name: primaryName })}
          amount={contributing403bAmount}
          calculating={calculating}
        />
        {hasSpouse && (
          <CalculatedAmount
            label={t('403(b) Amount — {{name}}', { name: spouseName })}
            amount={spouseContributing403bAmount}
            calculating={calculating}
          />
        )}
      </FieldRow>

      {seniorStaff && (
        <>
          <FieldRow label={t('MHA Amount')} helperText={seniorStaffOnly}>
            <GoalSettingsNumberField
              name="spouseMhaAmount"
              label={t('MHA Amount')}
              adornment="currency"
            />
          </FieldRow>

          <FieldRow label={t('Advocacy')} helperText={seniorStaffOnly}>
            <GoalSettingsNumberField
              name="advocacyTransfers"
              label={t('Advocacy')}
              personName={primaryName}
              adornment="currency"
            />
          </FieldRow>
        </>
      )}

      <ColumnHeaderRow columns={[sharedHeader]} />

      {seniorStaff && <HouseholdTransferRows />}

      <FieldRow
        label={t('Geographic Location')}
        helperText={t("Determines staff's cost-of-living multiplier")}
      >
        <GoalSettingsSelect
          name="geographicLocation"
          label={t('Geographic Location')}
          options={geographicLocationOptions}
        />
      </FieldRow>

      <FieldRow label={t('Student Loan Payment')}>
        <GoalSettingsNumberField
          name="studentLoanMonthlyPayment"
          label={t('Student Loan Payment')}
          adornment="currency"
        />
      </FieldRow>

      <FieldRow label={t('Car Loan Payment')}>
        <GoalSettingsNumberField
          name="carLoanMonthlyPayment"
          label={t('Car Loan Payment')}
          adornment="currency"
        />
      </FieldRow>

      <FieldRow label={t('Credit Card Payment')}>
        <GoalSettingsNumberField
          name="creditCardDebtMonthlyPayment"
          label={t('Credit Card Payment')}
          adornment="currency"
        />
      </FieldRow>

      <FieldRow
        label={t('Other Expenses')}
        helperText={t('Additional monthly needs not covered above')}
      >
        <GoalSettingsNumberField
          name="otherExpenses"
          label={t('Other Expenses')}
          adornment="currency"
        />
      </FieldRow>

      <SolidMonthlySupportRow
        calculated={calculations.calculatedSolidMonthlySupport}
      />
    </Section>
  );
};
