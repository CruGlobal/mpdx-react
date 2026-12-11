import React, { useMemo } from 'react';
import { Box, MenuItem } from '@mui/material';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { useEffectiveDateOptions } from '../../SalaryCalculator/EffectiveDateStep/useEffectiveDateOptions';
import { NsAutosaveTextField } from '../Autosave/NsAutosaveTextField';

/** The first payroll date for Full or Partial Pay, from the upcoming payroll dates */
export const PayStartDateField: React.FC = () => {
  const { t } = useTranslation();
  const dateOptions = useEffectiveDateOptions();
  const noOptions = dateOptions?.length === 0;

  const schema = useMemo(
    () =>
      yup.object({
        effectiveDate: yup
          .string()
          .oneOf(
            dateOptions?.map((option) => option.value) ?? [],
            t('Please choose a pay start date from the list'),
          )
          .required(t('Please select a pay start date')),
      }),
    [t, dateOptions],
  );

  return (
    <Box maxWidth={260}>
      <NsAutosaveTextField
        select
        fieldName="effectiveDate"
        schema={schema}
        label={t('Pay start date')}
        required
        disabled={noOptions}
        InputLabelProps={noOptions ? { shrink: true } : undefined}
        SelectProps={{
          MenuProps: { PaperProps: { style: { maxHeight: 300 } } },
          ...(noOptions && {
            displayEmpty: true,
            renderValue: () => t('No dates available'),
          }),
        }}
      >
        {dateOptions?.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </NsAutosaveTextField>
    </Box>
  );
};
