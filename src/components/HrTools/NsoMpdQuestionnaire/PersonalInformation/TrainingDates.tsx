import React from 'react';
import AccessTime from '@mui/icons-material/AccessTime';
import CalendarTodayOutlined from '@mui/icons-material/CalendarTodayOutlined';
import { Box, Stack, Typography } from '@mui/material';
import { DateTime } from 'luxon';
import { useTranslation } from 'react-i18next';
import { useLocale } from 'src/hooks/useLocale';
import { dateFormat } from 'src/lib/intlFormat';
import { deadlineFormat } from '../../Shared/questionnaireDeadline';
import { useNsoMpdQuestionnaire } from '../Shared/NsoMpdQuestionnaireContext';

const DateBox: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
}> = ({ icon, label, value }) => (
  <Stack
    direction="row"
    spacing={1.5}
    p={2}
    borderRadius={1}
    bgcolor="grey.100"
  >
    {icon}
    <div>
      <Typography component="dt" variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography component="dd" fontWeight="bold" m={0}>
        {value}
      </Typography>
    </div>
  </Stack>
);

/** The household's training start and the form's due date, shown once at the top of Step 1. */
export const TrainingDates: React.FC = () => {
  const { t } = useTranslation();
  const locale = useLocale();
  const { questionnaire } = useNsoMpdQuestionnaire();

  if (!questionnaire) {
    return null;
  }

  const { trainingName, trainingStartDate, deadline, locked, completed } =
    questionnaire;
  const showTraining = !!trainingName && !!trainingStartDate;
  // Locked or submitted forms get their own notice on every step instead
  const showDue = !!deadline && !locked && !completed;
  if (!showTraining && !showDue) {
    return null;
  }

  return (
    <Box
      component="dl"
      display="grid"
      gridTemplateColumns="repeat(auto-fit, minmax(240px, 1fr))"
      gap={1.5}
      m={0}
    >
      {showTraining && (
        <DateBox
          icon={<CalendarTodayOutlined color="primary" />}
          label={trainingName}
          value={t('Starting on {{date}}', {
            date: dateFormat(DateTime.fromISO(trainingStartDate), locale),
          })}
        />
      )}
      {showDue && (
        <DateBox
          icon={<AccessTime color="primary" />}
          label={t('Complete this form by')}
          value={deadlineFormat(deadline, locale)}
        />
      )}
    </Box>
  );
};
