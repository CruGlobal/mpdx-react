import React, { useMemo } from 'react';
import { Stack } from '@mui/material';
import { TFunction, useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { CurrencyAdornment } from 'src/components/HrTools/Shared/Adornments';
import {
  NewStaffQuestionnaireNsoHousingEnum,
  NewStaffQuestionnaireNsoSessionsEnum,
} from 'src/graphql/types.generated';
import {
  getLocalizedNsoHousing,
  getLocalizedNsoHousingDescription,
} from 'src/lib/functions/getLocalizedNsoHousing';
import { getLocalizedNsoSessions } from 'src/lib/functions/getLocalizedNsoSessions';
import { useNsoMpdQuestionnaire } from '../Shared/NsoMpdQuestionnaireContext';
import { NumberQuestion } from '../Shared/NumberQuestion';
import { RadioOption, RadioQuestion } from '../Shared/RadioQuestion';
import { getAmountSchema } from '../Shared/helpers/getAmountSchema';
import { getWholeNumberSchema } from '../Shared/helpers/getWholeNumberSchema';

export const getNsoDetailsSchema = (t: TFunction) =>
  yup.object({
    nsoHousing: yup.string().required(t('Please select an answer.')),
    nsoSessions: yup.string().required(t('Please select an answer.')),
    nsoSpecialNeedsSupportReceived: getAmountSchema(t),
    childcareChildrenCount: getWholeNumberSchema(
      t,
      t('Please enter a number, or 0 if you have none.'),
    ),
  });

export const NsoDetails: React.FC = () => {
  const { t } = useTranslation();
  const { questionnaire } = useNsoMpdQuestionnaire();

  const schema = useMemo(() => getNsoDetailsSchema(t), [t]);

  const housingOptions = useMemo<RadioOption[]>(
    () =>
      [
        NewStaffQuestionnaireNsoHousingEnum.SingleRoom,
        NewStaffQuestionnaireNsoHousingEnum.SharedRoom,
        NewStaffQuestionnaireNsoHousingEnum.CoupleRoom,
        NewStaffQuestionnaireNsoHousingEnum.FamilyRoom,
        NewStaffQuestionnaireNsoHousingEnum.LocalCommuting,
      ].map((value) => ({
        value,
        label: getLocalizedNsoHousing(t, value),
        description: getLocalizedNsoHousingDescription(t, value),
      })),
    [t],
  );

  const sessionOptions = useMemo<RadioOption[]>(
    () =>
      [
        NewStaffQuestionnaireNsoSessionsEnum.IbsAndNso,
        NewStaffQuestionnaireNsoSessionsEnum.Nso,
      ].map((value) => ({ value, label: getLocalizedNsoSessions(t, value) })),
    [t],
  );

  return (
    <Stack spacing={4}>
      <RadioQuestion
        fieldName="nsoHousing"
        schema={schema}
        label={t('Which of the following describes your NSO housing?')}
        options={housingOptions}
      />

      <RadioQuestion
        fieldName="nsoSessions"
        schema={schema}
        label={t('Which describes the sessions you are attending?')}
        options={sessionOptions}
      />

      <NumberQuestion
        fieldName="nsoSpecialNeedsSupportReceived"
        schema={schema}
        question={t(
          'How much special needs support have you already received for NSO?',
        )}
        helperText={t(
          'Round to the nearest dollar. Please enter 0 if you have none.',
        )}
        startAdornment={<CurrencyAdornment />}
      />

      {questionnaire?.childcareOffered && (
        <NumberQuestion
          fieldName="childcareChildrenCount"
          schema={schema}
          question={t(
            'If you are a parent with children in Childcare, please enter how many.',
          )}
          helperText={t('Please enter 0 if this does not apply to you.')}
        />
      )}
    </Stack>
  );
};
