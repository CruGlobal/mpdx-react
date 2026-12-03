import React from 'react';
import { Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

interface CurrentYearBackpayNoteProps {
  id: string;
  mustMove: boolean;
}

export const CurrentYearBackpayNote: React.FC<CurrentYearBackpayNoteProps> = ({
  id,
  mustMove,
}) => {
  const { t } = useTranslation();

  return mustMove ? (
    <Typography id={id} variant="body2" color="error" sx={{ mt: 1 }}>
      {t(
        "Move this amount to Previous Year's Salary Not Received. This year's salary not received can't be requested from 12/29 through the end of February.",
      )}
    </Typography>
  ) : (
    <Typography id={id} variant="body2" color="text.secondary" sx={{ mt: 1 }}>
      {t(
        "From 12/29 through the end of February, put last year's short pay in Previous Year's Salary Not Received. This field opens again March 1.",
      )}
    </Typography>
  );
};
