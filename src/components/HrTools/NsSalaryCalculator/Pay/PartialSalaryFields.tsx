import React, { useMemo } from 'react';
import { Box, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { useLocale } from 'src/hooks/useLocale';
import { amount } from 'src/lib/yupHelpers';
import { CurrencyAdornment } from '../../Shared/Adornments';
import { NsAutosaveTextField } from '../Autosave/NsAutosaveTextField';
import { NsPerson, useNsPeople } from '../SalaryLines/NsLinesTable';
import { PARTIAL_MINIMUM, formatMax, partialMaximum } from '../payRules';

const usePartialSchema = (person: NsPerson) => {
  const { t } = useTranslation();
  const locale = useLocale();
  const fieldName = person.isSpouse ? 'spousePartialSalary' : 'partialSalary';

  return useMemo(() => {
    const max = partialMaximum(person.calculations);
    const maxAmount = formatMax(max, locale);
    // The signed-in person reads "your"; a joining spouse is named
    const maxMessage = person.isSpouse
      ? t(
          "Partial salary cannot be more than {{name}}'s line 11 salary ({{amount}})",
          { name: person.firstName, amount: maxAmount },
        )
      : t(
          'Partial salary cannot be more than your line 11 salary ({{amount}})',
          { amount: maxAmount },
        );

    return yup.object({
      [fieldName]: amount(t('Partial salary'), t, {
        required: true,
        min: PARTIAL_MINIMUM,
        minMessage: t('Partial salary must be at least {{amount}}', {
          amount: formatMax(PARTIAL_MINIMUM, locale),
        }),
        max,
        maxMessage,
      }),
    });
  }, [t, locale, person, fieldName]);
};

const PartialSalaryField: React.FC<{ person: NsPerson }> = ({ person }) => {
  const { t } = useTranslation();
  const schema = usePartialSchema(person);

  return (
    <NsAutosaveTextField
      fieldName={person.isSpouse ? 'spousePartialSalary' : 'partialSalary'}
      schema={schema}
      label={t("{{name}}'s partial salary (line 16)", {
        name: person.firstName,
      })}
      type="number"
      required
      InputProps={{ startAdornment: <CurrencyAdornment /> }}
    />
  );
};

/** One yearly partial salary input per joining person: stacked on phones, side by side above */
export const PartialSalaryFields: React.FC = () => {
  const people = useNsPeople();

  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}>
      {people.map((person) => (
        <Box key={person.key} flex={1}>
          <PartialSalaryField person={person} />
        </Box>
      ))}
    </Stack>
  );
};
