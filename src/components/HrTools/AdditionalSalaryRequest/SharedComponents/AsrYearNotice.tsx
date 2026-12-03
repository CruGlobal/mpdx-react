import React from 'react';
import { Alert } from '@mui/material';
import { DateTime } from 'luxon';
import { useTranslation } from 'react-i18next';
import { useAdditionalSalaryRequest } from '../Shared/AdditionalSalaryRequestContext';

export const AsrYearNotice: React.FC = () => {
  const { t } = useTranslation();
  const { requestData } = useAdditionalSalaryRequest();
  const asrYear = requestData?.latestAdditionalSalaryRequest?.asrYear;

  if (!asrYear || asrYear <= DateTime.now().year) {
    return null;
  }

  return (
    <Alert severity="info">
      {t('Requests submitted after December 28 count toward {{year}}.', {
        year: DateTime.now().year + 1,
      })}
    </Alert>
  );
};
