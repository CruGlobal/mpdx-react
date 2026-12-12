import React from 'react';
import { TableCell, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { useFormatters } from 'src/components/HrTools/Shared/useFormatters';
import { AutosaveTextField } from '../../Autosave/AutosaveTextField';
import { useSalaryCalculator } from '../../SalaryCalculatorContext/SalaryCalculatorContext';

/**
 * The spouse's cell in a row. A new staff spouse's salary comes from their
 * goal, so it shows a dash instead of the children.
 */
export const SpouseSalaryCell: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { hcmSpouse, newStaffSpouse } = useSalaryCalculator();
  if (!hcmSpouse) {
    return null;
  }

  return <TableCell>{newStaffSpouse ? '–' : children}</TableCell>;
};

/**
 * The spouse's requested salary. A new staff spouse's salary is set by their
 * goal, so it is shown instead of asked for.
 */
export const SpouseRequestedSalaryCell: React.FC<{ schema: yup.Schema }> = ({
  schema,
}) => {
  const { t } = useTranslation();
  const { hcmSpouse, newStaffSpouse } = useSalaryCalculator();
  const { formatCurrency } = useFormatters();
  if (!hcmSpouse) {
    return null;
  }

  return (
    <TableCell>
      {newStaffSpouse ? (
        <>
          <Typography>{formatCurrency(newStaffSpouse.salary)}</Typography>
          <Typography variant="caption" color="textSecondary" display="block">
            {t(
              "Set by your spouse's New Staff goal and their pay choice below. To change the goal amount, talk with their MPD Coach.",
            )}
          </Typography>
        </>
      ) : (
        <AutosaveTextField
          fieldName="spouseSalary"
          schema={schema}
          label={t('Spouse requested salary')}
          required
        />
      )}
    </TableCell>
  );
};
