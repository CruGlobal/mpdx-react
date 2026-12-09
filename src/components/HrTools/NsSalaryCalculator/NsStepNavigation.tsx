import { useRouter } from 'next/router';
import React, { useState } from 'react';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { Box, Button, ButtonProps, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAutosaveForm } from 'src/components/Shared/Autosave/AutosaveForm';
import { SalaryRequestStatusEnum } from 'src/graphql/types.generated';
import { useAccountListId } from 'src/hooks/useAccountListId';
import { useDeleteSalaryCalculationMutation } from '../SalaryCalculator/Shared/DeleteSalaryCalculation.generated';
import { SubmitModal } from '../Shared/CalculationReports/SubmitModal/SubmitModal';
import { useSubmitNsSalaryCalculationMutation } from './NsSalaryCalculation.generated';
import {
  NsSalaryRequest,
  useNsSalaryCalculator,
} from './NsSalaryCalculatorContext';
import { isInfoComplete, isPayComplete, needsEffectiveDate } from './payRules';

export const NS_SUMMARY_STEP_INDEX = 3;
const PAY_STEP_INDEX = 2;

/** Whether the step's own rules pass, before any text field validation */
const isStepComplete = (
  currentIndex: number,
  request: NsSalaryRequest | null,
): boolean => {
  switch (currentIndex) {
    case 0:
      return isInfoComplete(request);
    case PAY_STEP_INDEX:
      return isPayComplete(request);
    case NS_SUMMARY_STEP_INDEX:
      return isInfoComplete(request) && isPayComplete(request);
    default:
      return true;
  }
};

/**
 * Whether the step shows text inputs, so AutosaveForm's allValid applies. allValid stays false
 * until a field registers, so it must not gate a step with no text inputs (step 2, and step 3
 * with Delayed Payroll, which has no pay start date).
 */
const hasTextInputs = (
  currentIndex: number,
  request: NsSalaryRequest | null,
): boolean => {
  switch (currentIndex) {
    case PAY_STEP_INDEX:
      return needsEffectiveDate(request?.payOption);
    case NS_SUMMARY_STEP_INDEX:
      return true;
    default:
      return false;
  }
};

const useCanProceed = (): boolean => {
  const { currentIndex, request } = useNsSalaryCalculator();
  const { allValid } = useAutosaveForm();
  if (!isStepComplete(currentIndex, request)) {
    return false;
  }
  return allValid || !hasTextInputs(currentIndex, request);
};

export const NsDiscardButton: React.FC<ButtonProps> = (props) => {
  const { t } = useTranslation();
  const { push } = useRouter();
  const accountListId = useAccountListId();
  const { request } = useNsSalaryCalculator();
  const [deleteRequest, { loading: deleting }] =
    useDeleteSalaryCalculationMutation();
  const [dialogOpen, setDialogOpen] = useState(false);

  // Only a draft can be discarded. Deleting a sent request would cancel it, which goes through
  // the MPD coach instead.
  if (request?.status !== SalaryRequestStatusEnum.InProgress) {
    return null;
  }

  const handleDiscard = async () => {
    await deleteRequest({
      variables: { input: { id: request.id } },
      update: (cache) => {
        // Make the landing load the latest request again instead of showing the deleted draft
        cache.evict({ id: 'ROOT_QUERY', fieldName: 'latestSalaryRequest' });
      },
    });
    push(`/accountLists/${accountListId}/hrTools/nsSalaryCalculator`);
  };

  return (
    <>
      <Button
        {...props}
        variant="text"
        onClick={() => setDialogOpen(true)}
        color="error"
      >
        <Typography fontWeight="bold">{t('Discard')}</Typography>
      </Button>
      {dialogOpen && (
        <SubmitModal
          formTitle={t('New Staff Salary Request')}
          handleClose={() => setDialogOpen(false)}
          handleConfirm={handleDiscard}
          isDiscard
          submitting={deleting}
        />
      )}
    </>
  );
};

export const NsBackButton: React.FC<ButtonProps> = (props) => {
  const { t } = useTranslation();
  const { handlePreviousStep, currentIndex } = useNsSalaryCalculator();

  return (
    <Button
      {...props}
      variant="contained"
      startIcon={<ChevronLeftIcon />}
      onClick={handlePreviousStep}
      disabled={props.disabled || currentIndex === 0}
      color="inherit"
    >
      <Typography fontWeight="bold">{t('Back')}</Typography>
    </Button>
  );
};

export const NsContinueButton: React.FC<ButtonProps> = (props) => {
  const { t } = useTranslation();
  const { handleNextStep } = useNsSalaryCalculator();

  return (
    <Button
      {...props}
      variant="contained"
      endIcon={<ChevronRightIcon />}
      onClick={handleNextStep}
    >
      <Typography fontWeight="bold">{t('Continue')}</Typography>
    </Button>
  );
};

export const NsSubmitButton: React.FC<ButtonProps> = (props) => {
  const { t } = useTranslation();
  const { request, handleNextStep, trackMutation } = useNsSalaryCalculator();
  const [submit, { loading: submitting }] =
    useSubmitNsSalaryCalculationMutation();
  const [dialogOpen, setDialogOpen] = useState(false);

  if (!request) {
    return null;
  }

  const handleSubmit = async () => {
    try {
      await trackMutation(submit({ variables: { id: request.id } }));
    } catch {
      // The global error link shows the API's message. Stay on Summary so nothing is lost.
      setDialogOpen(false);
      return;
    }
    setDialogOpen(false);
    handleNextStep();
  };

  return (
    <>
      <Button
        {...props}
        variant="contained"
        endIcon={<ChevronRightIcon />}
        onClick={() => setDialogOpen(true)}
      >
        <Typography fontWeight="bold">{t('Submit')}</Typography>
      </Button>
      {dialogOpen && (
        <SubmitModal
          formTitle={t('New Staff Salary Request')}
          handleClose={() => setDialogOpen(false)}
          handleConfirm={handleSubmit}
          overrideTitle={t(
            'Are you ready to send your New Staff Salary Request?',
          )}
          overrideContent={t('You are sending your New Staff Salary Request.')}
          overrideSubContent={t(
            'Once sent, your request will be processed as is.',
          )}
          submitting={submitting}
        />
      )}
    </>
  );
};

export const NsStepNavigation: React.FC = () => {
  const { currentIndex, steps, editing } = useNsSalaryCalculator();
  const canProceed = useCanProceed();

  // No navigation when viewing a sent request or on the Receipt step
  if (!editing || currentIndex === steps.length - 1) {
    return null;
  }

  return (
    <Box
      display="flex"
      justifyContent="space-between"
      alignItems="center"
      flexWrap="wrap"
      gap={1}
    >
      <Box>
        <NsDiscardButton />
      </Box>
      <Stack direction="row" spacing={1}>
        <NsBackButton />
        {currentIndex === NS_SUMMARY_STEP_INDEX ? (
          <NsSubmitButton disabled={!canProceed} />
        ) : (
          <NsContinueButton disabled={!canProceed} />
        )}
      </Stack>
    </Box>
  );
};
