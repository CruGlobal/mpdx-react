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
import { getTrainingDisplayName } from '../Shared/helpers/getTrainingDisplayName';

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
    <Box component="dl" m={0}>
      <Typography component="dt" variant="body2">
        {label}
      </Typography>
      <Typography component="dd" fontWeight="bold" m={0}>
        {value}
      </Typography>
    </Box>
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

  const { trainingStartDate, deadline, locked, completed } = questionnaire;
  const trainingName = getTrainingDisplayName(questionnaire.trainingName);
  const showTraining = !!trainingName && !!trainingStartDate;
  // A locked form explains itself on every step (DeadlineNotice); a submitted one has no due date
  const showDue = !!deadline && !locked && !completed;
  if (!showTraining && !showDue) {
    return null;
  }

  return (
    <Box
      display="grid"
      gridTemplateColumns="repeat(auto-fit, minmax(min(240px, 100%), 1fr))"
      gap={1.5}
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
