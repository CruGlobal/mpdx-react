import { useRouter } from 'next/router';
import React, { useState } from 'react';
import { Alert, Box, Divider, Link, Stack, Typography } from '@mui/material';
import { useSnackbar } from 'notistack';
import { useTranslation } from 'react-i18next';
import { Confirmation } from 'src/components/Shared/Modal/Confirmation/Confirmation';
import { useAccountListId } from 'src/hooks/useAccountListId';
import { useApplyGoalAndLocation } from 'src/hooks/useApplyGoalAndLocation';
import { BackButton } from '../Shared/BackButton';
import { useNsoMpdQuestionnaire } from '../Shared/NsoMpdQuestionnaireContext';
import { NsoMpdQuestionnaireLayout } from '../Shared/NsoMpdQuestionnaireLayout';
import { QuestionnaireActionButton } from '../Shared/QuestionnaireActionButton';
import { getIncompleteSteps } from '../Shared/stepCompletion';
import { SubmittedNotice } from './SubmittedNotice';
import { SummarySection } from './SummarySection';
import { SummarySectionData, useSummarySections } from './useSummarySections';

const SummaryIntro: React.FC<{
  readOnly: boolean;
  completed: boolean;
}> = ({ readOnly, completed }) => {
  const { t } = useTranslation();

  // Locked by the deadline before submitting: the layout's deadline notice says so
  if (readOnly && !completed) {
    return null;
  }
  if (readOnly) {
    return <SubmittedNotice />;
  }

  return (
    <Typography variant="body1">
      {t(
        'Please review your information below, then select Submit to finish. Once submitted, you will be redirected to the dashboard and will not be able to make any further changes.',
      )}
    </Typography>
  );
};

const MissingInfoAlert: React.FC<{
  sections: SummarySectionData[];
  onSelect: (step: SummarySectionData['step']) => void;
}> = ({ sections, onSelect }) => {
  const { t } = useTranslation();

  return (
    <Alert severity="error" sx={{ mx: 4, '& ul': { m: 0, pl: 3 } }}>
      {t('Your form is missing information.')}
      <ul>
        {sections.map((section) => (
          <li key={section.step}>
            <Link
              component="button"
              type="button"
              onClick={() => onSelect(section.step)}
            >
              {section.title}
            </Link>
          </li>
        ))}
      </ul>
    </Alert>
  );
};

export const Summary: React.FC = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const { enqueueSnackbar } = useSnackbar();
  const accountListId = useAccountListId();
  const {
    questionnaire,
    readOnly,
    handleStepChange,
    handleBack,
    completeQuestionnaire,
  } = useNsoMpdQuestionnaire();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const sections = useSummarySections();

  const incompleteSteps = getIncompleteSteps(questionnaire);
  const canSubmit = incompleteSteps.length === 0;
  const incompleteSections = sections.filter((section) =>
    incompleteSteps.includes(section.step),
  );

  const {
    applyMonthlyGoal,
    geographicLocationChanged,
    normalizedGeographicLocation,
  } = useApplyGoalAndLocation(questionnaire?.geographicLocation ?? null);

  // Complete the questionnaire, then redirect to the dashboard on success.
  const handleSubmit = async () => {
    // A spouse may have submitted since this dialog opened
    if (readOnly) {
      return;
    }
    await completeQuestionnaire();

    if (geographicLocationChanged) {
      applyMonthlyGoal();
    }

    enqueueSnackbar(t('Questionnaire submitted successfully.'), {
      variant: 'success',
    });
    await router.push(`/accountLists/${accountListId}`);
  };

  const message = (
    <>
      {t(
        "Once you submit, you won't be able to make any more changes. Do you want to continue?",
      )}
      {geographicLocationChanged && (
        <Alert severity="info" sx={{ mt: 2 }}>
          {t(
            'Your default location multiplier will be updated to {{geographicLocation}} in your account settings.',
            { geographicLocation: normalizedGeographicLocation },
          )}
        </Alert>
      )}
    </>
  );

  return (
    <NsoMpdQuestionnaireLayout>
      <Box mx={4} my={2}>
        <Stack spacing={2}>
          <Typography variant="h5">{t('Summary')}</Typography>
          <SummaryIntro
            readOnly={readOnly}
            completed={!!questionnaire?.completed}
          />
        </Stack>
        <Divider sx={{ mx: -4, my: 4 }} />
        <Stack spacing={4}>
          {sections.map((section) => (
            <SummarySection
              key={section.title}
              title={section.title}
              rows={section.rows}
              onEdit={
                readOnly ? undefined : () => handleStepChange(section.step)
              }
            />
          ))}
        </Stack>
      </Box>

      {!readOnly && !canSubmit && (
        <MissingInfoAlert
          sections={incompleteSections}
          onSelect={handleStepChange}
        />
      )}

      {/* Once submitted, the step icons are enough to read the answers */}
      {!questionnaire?.completed && (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} mx={4}>
          <BackButton onClick={handleBack} />
          {!readOnly && (
            <QuestionnaireActionButton
              onClick={() => setConfirmOpen(true)}
              disabled={!canSubmit}
            >
              {t('Submit')}
            </QuestionnaireActionButton>
          )}
        </Stack>
      )}

      <Confirmation
        isOpen={confirmOpen}
        title={t('Submit Questionnaire')}
        message={message}
        confirmLabel={t('Submit')}
        cancelLabel={t('Cancel')}
        mutation={handleSubmit}
        handleClose={() => setConfirmOpen(false)}
      />
    </NsoMpdQuestionnaireLayout>
  );
};
