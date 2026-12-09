import { useMemo } from 'react';
import { Alert } from '@mui/material';
import { useFormikContext } from 'formik';
import { useTranslation } from 'react-i18next';
import { CompleteFormValues } from '../AdditionalSalaryRequest';
import { useAdditionalSalaryRequest } from '../Shared/AdditionalSalaryRequestContext';
import { getTotal } from '../Shared/Helper/getTotal';
import { useCurrentYearBackpayWindow } from '../Shared/useCurrentYearBackpayWindow';

export const ValidationAlert: React.FC = () => {
  const { t } = useTranslation();
  const { submitCount, values, errors } =
    useFormikContext<CompleteFormValues>();
  const { salaryInfo, isInternational, fieldConfig } =
    useAdditionalSalaryRequest();
  const { mustMove } = useCurrentYearBackpayWindow(
    values.currentYearSalaryNotReceived,
  );

  const exceedingLimitFields = useMemo(() => {
    if (!submitCount || !salaryInfo) {
      return [];
    }

    return fieldConfig
      .filter(({ key, salaryInfoIntKey, salaryInfoUssKey }) => {
        if (!salaryInfoIntKey || !salaryInfoUssKey) {
          return false;
        }
        const maxKey = isInternational ? salaryInfoIntKey : salaryInfoUssKey;
        const max = salaryInfo[maxKey] as number | undefined;
        if (!max) {
          return false;
        }
        const value = parseFloat(
          values[key as keyof CompleteFormValues] as string,
        );
        return !isNaN(value) && value > max;
      })
      .map(({ label }) => label);
  }, [submitCount, salaryInfo, isInternational, values, fieldConfig]);

  const hasRequiredErrors = Object.keys(errors).some((key) =>
    [
      'phoneNumber',
      'emailAddress',
      'additionalInfo',
      'electionType403b',
    ].includes(key),
  );

  const hasErrors =
    hasRequiredErrors ||
    exceedingLimitFields.length > 0 ||
    !!errors.totalAdditionalSalaryRequested ||
    mustMove;

  if (!submitCount || !hasErrors) {
    return null;
  }

  return (
    <Alert severity="error" sx={{ mt: 2, '& ul': { m: 0, pl: 3 } }}>
      {t('Your form is missing information.')}
      <ul>
        {hasRequiredErrors && (
          <li>{t('Please enter a value for all required fields.')}</li>
        )}
        {exceedingLimitFields.length > 0 && (
          <li>
            {t('The following fields exceed their limits: {{fields}}', {
              fields: exceedingLimitFields.join(', '),
            })}
          </li>
        )}
        {errors.totalAdditionalSalaryRequested && (
          <li>
            {getTotal(values) > 0
              ? t(
                  'Your total additional salary requested exceeds the amount available for this request.',
                )
              : t(
                  'Enter an amount in at least one category before submitting.',
                )}
          </li>
        )}
        {mustMove && (
          <li>
            {t(
              "Move this year's salary not received to Previous Year's Salary Not Received.",
            )}
          </li>
        )}
      </ul>
    </Alert>
  );
};
