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
import { NsPerson, useNsPeople } from '../SalaryLines/NsLinesTable';
import { YesNoQuestion, useRadioValidity } from '../Shared/YesNoQuestion';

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

/**
 * Saving Yes rules out Delayed Payroll for that person, so their own Delayed choice is cleared in
 * the same save. A joining spouse saves their answers as spousePreviouslyHired/spousePayOption.
 */
const previouslyHiredAttributes = (
  person: NsPerson,
  previouslyHired: boolean,
): NsSalaryAttributes => {
  const clearPayOption =
    previouslyHired && person.payOption === SalaryRequestPayOption.Delayed;
  if (person.isSpouse) {
    return clearPayOption
      ? { spousePreviouslyHired: previouslyHired, spousePayOption: null }
      : { spousePreviouslyHired: previouslyHired };
  }
  return clearPayOption
    ? { previouslyHired, payOption: null }
    : { previouslyHired };
};

const useHiredQuestion = (person: NsPerson): string => {
  const { t } = useTranslation();
  if (!person.isSpouse) {
    return t(
      'Has Cru ever hired you before, for example as an intern or part-time field staff?',
    );
  }
  // HCM may not have the spouse's record yet
  if (!person.firstName) {
    return t(
      'Has Cru ever hired your spouse before, for example as an intern or part-time field staff?',
    );
  }
  return t(
    'Has Cru ever hired {{name}} before, for example as an intern or part-time field staff?',
    { name: person.firstName },
  );
};

const PreviouslyHiredQuestion: React.FC<{ person: NsPerson }> = ({
  person,
}) => {
  const { editing } = useNsSalaryCalculator();
  const saveField = useNsSaveField();
  const question = useHiredQuestion(person);
  const answered =
    person.previouslyHired !== null && person.previouslyHired !== undefined;
  useRadioValidity(
    person.isSpouse ? 'spousePreviouslyHired' : 'previouslyHired',
    answered,
  );

  const handleChange = (previouslyHired: boolean) => {
    // The global error link shows a failed save
    saveField(previouslyHiredAttributes(person, previouslyHired)).catch(
      () => {},
    );
  };

  return (
    <YesNoQuestion
      question={question}
      value={person.previouslyHired}
      onChange={handleChange}
      disabled={!editing}
    />
  );
};

export const NsYourInformationStep: React.FC = () => {
  const { t } = useTranslation();
  const people = useNsPeople();

  return (
    <Stack gap={3}>
      <Typography variant="h4">{t('Your Information')}</Typography>
      <NamesAndLocation />
      {people.map((person) => (
        <PreviouslyHiredQuestion key={person.key} person={person} />
      ))}
    </Stack>
  );
};
