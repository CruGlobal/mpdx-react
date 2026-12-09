import React from 'react';
import {
  CardContent,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { SalaryRequestPayOption } from 'src/graphql/types.generated';
import { StepCard } from '../../SalaryCalculator/Shared/StepCard';
import { useNsSaveField } from '../Autosave/useNsSaveField';
import {
  NsSalaryAttributes,
  useNsSalaryCalculator,
} from '../NsSalaryCalculatorContext';
import { YesNoQuestion, useRadioValidity } from '../Shared/YesNoQuestion';
import { isInfoComplete } from '../payRules';

interface StaffInfo {
  preferredName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
}

const fullName = (staffInfo: StaffInfo | undefined): string =>
  [staffInfo?.preferredName || staffInfo?.firstName, staffInfo?.lastName]
    .filter(Boolean)
    .join(' ');

const InfoRow: React.FC<{ label: string; value: string }> = ({
  label,
  value,
}) => (
  <TableRow>
    <TableCell component="th" scope="row">
      {label}
    </TableCell>
    <TableCell>{value}</TableCell>
  </TableRow>
);

const NamesAndLocation: React.FC = () => {
  const { t } = useTranslation();
  const { request, user, spouse } = useNsSalaryCalculator();

  return (
    <StepCard>
      <CardContent>
        <Table>
          <TableBody sx={{ 'tr:last-child > *': { borderBottom: 'none' } }}>
            <InfoRow label={t('Name')} value={fullName(user?.staffInfo)} />
            {spouse && (
              <InfoRow label={t('Spouse')} value={fullName(spouse.staffInfo)} />
            )}
            <InfoRow label={t('Location')} value={request?.location ?? ''} />
          </TableBody>
        </Table>
      </CardContent>
    </StepCard>
  );
};

/** Saving Yes rules out Delayed Payroll, so a Delayed choice is cleared in the same save */
const previouslyHiredAttributes = (
  previouslyHired: boolean,
  payOption: SalaryRequestPayOption | null | undefined,
): NsSalaryAttributes =>
  previouslyHired && payOption === SalaryRequestPayOption.Delayed
    ? { previouslyHired, payOption: null }
    : { previouslyHired };

const PreviouslyHiredQuestion: React.FC = () => {
  const { t } = useTranslation();
  const { request, editing } = useNsSalaryCalculator();
  const saveField = useNsSaveField();
  useRadioValidity('previouslyHired', isInfoComplete(request));

  // A senior staff spouse is not part of this request, so only a joining spouse is asked about
  const question = request?.spouseNewStaffCalculations
    ? t(
        'Has Cru ever hired you or your spouse before, for example as an intern or part-time field staff?',
      )
    : t(
        'Has Cru ever hired you before, for example as an intern or part-time field staff?',
      );

  const handleChange = (previouslyHired: boolean) => {
    // The global error link shows a failed save
    saveField(
      previouslyHiredAttributes(previouslyHired, request?.payOption),
    ).catch(() => {});
  };

  return (
    <YesNoQuestion
      question={question}
      value={request?.previouslyHired}
      onChange={handleChange}
      disabled={!editing}
    />
  );
};

export const NsYourInformationStep: React.FC = () => {
  const { t } = useTranslation();

  return (
    <Stack gap={3}>
      <Typography variant="h4">{t('Your Information')}</Typography>
      <NamesAndLocation />
      <PreviouslyHiredQuestion />
    </Stack>
  );
};
