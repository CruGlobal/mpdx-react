import React from 'react';
import { Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAdditionalSalaryRequest } from '../../Shared/AdditionalSalaryRequestContext';

interface CurrentYearBackpayNoteProps {
  id: string;
  mustMove: boolean;
}

export const CurrentYearBackpayNote: React.FC<CurrentYearBackpayNoteProps> = ({
  id,
  mustMove,
}) => {
  const { t } = useTranslation();
  const { requestData } = useAdditionalSalaryRequest();
  // The same year the field labels use, so the note matches them on 12/29-12/31
  const asrYear = requestData?.latestAdditionalSalaryRequest?.asrYear ?? 0;

  return mustMove ? (
    <Typography id={id} variant="body2" color="error" sx={{ mt: 1 }}>
      {t(
        "Move this amount to Previous Year's Salary Not Received. This year's salary not received can't be requested from 12/29 through the end of February.",
      )}
    </Typography>
  ) : (
    <Typography id={id} variant="body2" color="text.secondary" sx={{ mt: 1 }}>
      {t(
        "Opens March 1, {{year}}. Put any {{previousYear}} short pay in Previous year's ({{previousYear}}) salary not received, below.",
        { year: asrYear, previousYear: asrYear - 1 },
      )}
    </Typography>
  );
};
