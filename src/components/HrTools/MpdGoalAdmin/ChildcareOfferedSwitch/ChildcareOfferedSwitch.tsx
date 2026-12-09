import React from 'react';
import { FormControlLabel, Switch } from '@mui/material';
import { useSnackbar } from 'notistack';
import { useTranslation } from 'react-i18next';
import { useMpdGoalAdmin } from '../MpdGoalAdminContext';
import { useSetNewStaffCohortChildcareOfferedMutation } from './SetNewStaffCohortChildcareOffered.generated';

/** Turns childcare on or off for the selected training; read-only for coordinators. */
export const ChildcareOfferedSwitch: React.FC = () => {
  const { t } = useTranslation();
  const { enqueueSnackbar } = useSnackbar();
  const { selectedCohort, isGoalsAdmin } = useMpdGoalAdmin();
  const [setChildcareOffered, { loading }] =
    useSetNewStaffCohortChildcareOfferedMutation();

  const offered = !!selectedCohort?.childcareOffered;
  const status = offered ? t('Offered') : t('Not Offered');

  if (!isGoalsAdmin || !selectedCohort) {
    return <span>{selectedCohort ? status : '—'}</span>;
  }

  const handleChange = async (checked: boolean) => {
    try {
      await setChildcareOffered({
        variables: { input: { id: selectedCohort.id, offered: checked } },
        // Each row's MPD Goal is computed on the server from the childcare switch
        refetchQueries: ['NewStaffCohortAttendees'],
      });
    } catch {
      // The global Apollo error link already toasts; the switch keeps the saved value.
      return;
    }
    enqueueSnackbar(
      checked
        ? t('Childcare is now offered for {{training}}.', {
            training: selectedCohort.name,
          })
        : t('Childcare is no longer offered for {{training}}.', {
            training: selectedCohort.name,
          }),
      { variant: 'success' },
    );
  };

  return (
    <FormControlLabel
      sx={{ m: 0 }}
      control={
        <Switch
          size="small"
          checked={offered}
          disabled={loading}
          onChange={(event) => handleChange(event.target.checked)}
          slotProps={{
            // The accessible name keeps the visible Offered/Not Offered words for voice control
            input: {
              'aria-label': t('Childcare: {{status}}', { status }),
            },
          }}
        />
      }
      label={status}
    />
  );
};
