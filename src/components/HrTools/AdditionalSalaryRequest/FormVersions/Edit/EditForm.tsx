import React from 'react';
import { Stack, Typography } from '@mui/material';
import { useFormikContext } from 'formik';
import { Trans, useTranslation } from 'react-i18next';
import { NameDisplay } from 'src/components/HrTools/Shared/CalculationReports/NameDisplay/NameDisplay';
import { NameDisplaySkeleton } from 'src/components/HrTools/Shared/CalculationReports/NameDisplay/NameDisplaySkeleton';
import {
  CompleteFormValues,
  mainContentWidth,
} from '../../AdditionalSalaryRequest';
import { AdditionalSalaryRequest } from '../../CompleteForm/AdditionalSalaryRequest/AdditionalSalaryRequest';
import { ContactInformation } from '../../CompleteForm/ContactInformation/ContactInformation';
import { Deduction } from '../../CompleteForm/Deduction/Deduction';
import { NetAdditionalSalary } from '../../CompleteForm/NetAdditionalSalary/NetAdditionalSalary';
import { useAdditionalSalaryRequest } from '../../Shared/AdditionalSalaryRequestContext';
import { useApprovalNote } from '../../Shared/useApprovalNote';
import { useFormUserInfo } from '../../Shared/useFormUserInfo';
import { useNeedsApproval } from '../../Shared/useNeedsApproval';
import { useSalaryCalculations } from '../../Shared/useSalaryCalculations';
import { AsrYearNotice } from '../../SharedComponents/AsrYearNotice';
import { AvailableBalanceTooltip } from '../../SharedComponents/AvailableBalanceTooltip';
import { MissingLocationAlert } from '../../SharedComponents/MissingLocationAlert';
import { SpouseComponent } from '../../SharedComponents/SpouseComponent';
import { ValidationAlert } from '../../SharedComponents/ValidationAlert';
import { ApprovalProcess } from '../../SubmitModalAccordions/ApprovalProcess/ApprovalProcess';
import { TotalSalaryRequested } from '../../SubmitModalAccordions/TotalSalaryRequested/TotalSalaryRequested';

export const EditForm: React.FC = () => {
  const { t } = useTranslation();
  const { calculations, hcmLoading } = useAdditionalSalaryRequest();
  const { values } = useFormikContext<CompleteFormValues>();

  const { name, availableAccountBalance, remainingCap } = useFormUserInfo();
  const approvalNote = useApprovalNote();
  const individualCap = calculations?.currentSalaryCap ?? 0;

  const { exceedsCap } = useSalaryCalculations({
    values,
  });
  const needsApproval = useNeedsApproval(values);

  return (
    <Stack
      gap={4}
      py={4}
      px={{ xs: 0, sm: 4 }}
      width="100%"
      maxWidth={mainContentWidth}
    >
      <Typography variant="h4">{t('Edit Your Request')}</Typography>
      <Stack gap={0.5}>
        {hcmLoading ? (
          <NameDisplaySkeleton showContent columns={3} />
        ) : (
          <NameDisplay
            names={name ?? ''}
            titleOne={t('Available for This Request')}
            titleOneAdornment={<AvailableBalanceTooltip />}
            amountOne={availableAccountBalance}
            titleTwo={t('Your Maximum Allowable Salary (CAP)')}
            amountTwo={individualCap}
            titleThree={t('Remaining Allowable Salary')}
            amountThree={remainingCap}
            spouseComponent={<SpouseComponent />}
            note={approvalNote}
            showContent
          />
        )}
        <MissingLocationAlert />
        <AsrYearNotice />
      </Stack>
      <Typography variant="body1" paragraph>
        <Trans t={t}>
          Please enter the desired dollar amounts for the appropriate categories
          and review totals before submitting. Your Net Additional Salary
          calculated below represents the amount you will receive as an
          additional salary check (before taxes) and is equal to the amount you
          are requesting minus any amount being contributed to your 403(b).
        </Trans>
      </Typography>
      <AdditionalSalaryRequest />
      <Deduction />
      <NetAdditionalSalary />
      {exceedsCap && <TotalSalaryRequested onForm />}
      <ApprovalProcess onForm needsApproval={needsApproval} />
      <Typography variant="body1" paragraph>
        <Trans t={t}>
          If the above information is correct, please confirm your telephone
          number and email address and click &quot;Submit&quot; to process this
          form.
        </Trans>
      </Typography>
      <ContactInformation />
      <ValidationAlert />
    </Stack>
  );
};
