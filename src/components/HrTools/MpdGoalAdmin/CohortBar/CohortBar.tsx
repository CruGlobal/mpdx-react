import React, { useState } from 'react';
import { ErrorOutline } from '@mui/icons-material';
import {
  Box,
  Link,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { useSnackbar } from 'notistack';
import { useTranslation } from 'react-i18next';
import { ChildcareOfferedSwitch } from '../ChildcareOfferedSwitch/ChildcareOfferedSwitch';
import {
  DynamicEditTrainingCostsModal,
  preloadEditTrainingCostsModal,
} from '../EditTrainingCostsModal/DynamicEditTrainingCostsModal';
import { useMpdGoalAdmin } from '../MpdGoalAdminContext';
import { QuestionnaireDeadline } from '../QuestionnaireDeadline/QuestionnaireDeadline';
import { QuestionnaireOpenSwitch } from '../QuestionnaireOpenSwitch/QuestionnaireOpenSwitch';
import { TrainingCosts } from '../mpdGoalAdminHelpers';

interface StatProps {
  label: string;
  children: React.ReactNode;
}

const Stat: React.FC<StatProps> = ({ label, children }) => (
  <Box>
    <Typography
      variant="caption"
      color="text.secondary"
      sx={{ textTransform: 'uppercase', display: 'block' }}
    >
      {label}
    </Typography>
    <Typography variant="body2">{children}</Typography>
  </Box>
);

/** The training's questionnaire switch, deadline and childcare switch. */
const QuestionnaireStats: React.FC = () => {
  const { t } = useTranslation();

  return (
    <>
      <Stat label={t('Questionnaire')}>
        <QuestionnaireOpenSwitch />
      </Stat>
      <Stat label={t('Questionnaire Deadline')}>
        <QuestionnaireDeadline />
      </Stat>
      <Stat label={t('Childcare')}>
        <ChildcareOfferedSwitch />
      </Stat>
    </>
  );
};

export const CohortBar: React.FC = () => {
  const { t } = useTranslation();
  const { enqueueSnackbar } = useSnackbar();
  const {
    cohorts,
    selectedCohortId,
    setSelectedCohortId,
    selectedCohort,
    isGoalsAdmin,
    saveTrainingCosts,
  } = useMpdGoalAdmin();
  const [trainingCostsOpen, setTrainingCostsOpen] = useState(false);

  // Only a loaded cohort can be short its costs; an absent one is still loading.
  // Never for a coordinator, who cannot act on the prompt.
  const needsTrainingCosts =
    isGoalsAdmin && !!selectedCohort && !selectedCohort.hasTrainingCosts;

  const handleSaveTrainingCosts = async (costs: TrainingCosts) => {
    if (!selectedCohort) {
      return;
    }
    try {
      await saveTrainingCosts(selectedCohort.id, costs);
    } catch {
      // The global Apollo error link already toasts; keep the modal open to retry.
      return;
    }
    // MPDX-9913 specifies this toast; nothing on screen otherwise confirms the save.
    enqueueSnackbar(t('Per-Training Cost applied successfully.'), {
      variant: 'success',
    });
    setTrainingCostsOpen(false);
  };

  const trainingCostLink = (
    <Link
      component="button"
      type="button"
      underline="hover"
      disabled={!selectedCohort}
      onClick={() => setTrainingCostsOpen(true)}
      onMouseEnter={preloadEditTrainingCostsModal}
      sx={
        needsTrainingCosts
          ? (theme) => ({
              // MUI's warning palette is only 3.79:1 on white; the Cru vermilion
              // token clears WCAG AA for body2's 14px text.
              color: theme.palette.statusWarning.main,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.5,
            })
          : undefined
      }
    >
      {needsTrainingCosts ? (
        <>
          <ErrorOutline fontSize="small" />
          {t('Provide Training Cost')}
        </>
      ) : isGoalsAdmin ? (
        t('View/Edit')
      ) : (
        t('View')
      )}
    </Link>
  );

  return (
    <Stack
      // On phones the stats share rows under the select instead of stacking tall.
      direction={{ xs: 'row', sm: 'column', md: 'row' }}
      useFlexGap
      flexWrap={{ xs: 'wrap', sm: 'nowrap' }}
      spacing={{ xs: 2, sm: 4 }}
      alignItems={{ xs: 'flex-start', md: 'center' }}
      sx={{ mb: 2 }}
    >
      <TextField
        select
        label={t('Training')}
        size="small"
        value={selectedCohortId}
        onChange={(event) => setSelectedCohortId(event.target.value)}
        sx={{ minWidth: 220, flexBasis: { xs: '100%', sm: 'auto' } }}
        // An empty value with no matching MenuItem makes MUI warn.
        disabled={!cohorts.length}
      >
        {cohorts.map((cohort) => (
          <MenuItem key={cohort.id} value={cohort.id}>
            {cohort.name}
          </MenuItem>
        ))}
      </TextField>

      <Stat label={t('Training Size')}>
        {t('{{count}} New Staff', { count: selectedCohort?.trainingSize ?? 0 })}
      </Stat>
      <Stat label={t('NSO Date')}>{selectedCohort?.nsoDate ?? '—'}</Stat>
      <Stat label={t('Training Cost')}>
        {/* Only the costs-missing branch is tooltipped, and a disabled child
            would need a wrapper element for the tooltip to fire. */}
        {needsTrainingCosts ? (
          <Tooltip
            // Without this the tooltip becomes the button's aria-label and hides its text.
            describeChild
            title={t('Training costs are required to run & send goals.')}
          >
            {trainingCostLink}
          </Tooltip>
        ) : (
          trainingCostLink
        )}
      </Stat>
      <QuestionnaireStats />
      {trainingCostsOpen && (
        <DynamicEditTrainingCostsModal
          open
          readOnly={!isGoalsAdmin}
          cohortName={selectedCohort?.name}
          initialCosts={selectedCohort?.trainingCosts}
          onClose={() => setTrainingCostsOpen(false)}
          onSave={handleSaveTrainingCosts}
        />
      )}
    </Stack>
  );
};
