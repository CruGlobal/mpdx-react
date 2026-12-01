import React from 'react';
import { Alert, AlertTitle, Link, Typography } from '@mui/material';
import { DateTime } from 'luxon';
import { useTranslation } from 'react-i18next';
import { useLocale } from 'src/hooks/useLocale';
import { dateFormat, dateFormatShort } from 'src/lib/intlFormat';
import { useNsoMpdQuestionnaire } from '../Shared/NsoMpdQuestionnaireContext';

const MPD_TEAM_EMAIL = 'mpdhelp@cru.org';

/** The Summary's notice once the questionnaire is submitted: when, where the goal comes, and whom to ask. */
export const SubmittedNotice: React.FC = () => {
  const { t } = useTranslation();
  const locale = useLocale();
  const { questionnaire } = useNsoMpdQuestionnaire();

  const completedAt = questionnaire?.completedAt;
  const submittedAt = completedAt ? DateTime.fromISO(completedAt) : null;
  // OneApp names end in "Only" ("Winter 2027 NSO Only"), but IBS + NSO attendees also get their goal at NSO
  const trainingName = questionnaire?.trainingName?.replace(/\s+only$/i, '');
  const startDate = questionnaire?.trainingStartDate;

  return (
    <Alert severity="info">
      <AlertTitle>
        {submittedAt?.isValid
          ? t('Submitted on {{date}}', {
              date: dateFormatShort(submittedAt, locale),
            })
          : t('This questionnaire has been submitted.')}
      </AlertTitle>
      {trainingName && (
        <Typography variant="body2">
          {startDate
            ? t(
                "You'll receive your support goal at {{trainingName}} that begins on {{date}}.",
                {
                  trainingName,
                  date: dateFormat(DateTime.fromISO(startDate), locale),
                },
              )
            : t("You'll receive your support goal at {{trainingName}}.", {
                trainingName,
              })}
        </Typography>
      )}
      <Typography variant="body2">
        {t('Questions or need a change?')}{' '}
        <Link href={`mailto:${MPD_TEAM_EMAIL}`}>
          {t('Email the MPD Team.')}
        </Link>
      </Typography>
    </Alert>
  );
};
