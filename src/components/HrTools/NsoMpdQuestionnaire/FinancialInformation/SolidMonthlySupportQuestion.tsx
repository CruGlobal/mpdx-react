import React from 'react';
import { TFunction, useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { CurrencyAdornment } from 'src/components/HrTools/Shared/Adornments';
import { useNsoMpdQuestionnaire } from '../Shared/NsoMpdQuestionnaireContext';
import { NumberQuestion } from '../Shared/NumberQuestion';

const getSolidMonthlySupportHelperText = (
  t: TFunction,
  loading: boolean,
  prefilled: boolean,
): string => {
  if (loading) {
    return t('Loading your 14 Month Report…');
  }
  return prefilled
    ? t(
        "We filled this in from your 14 Month Report: each partner's average gift over the last 12 months, up to their commitment. Change it if it's not right.",
      )
    : t(
        "Each partner's average monthly gift over the last 12 months, up to their commitment.",
      );
};

interface SolidMonthlySupportQuestionProps {
  schema: yup.Schema;
  spouseName: string;
}

export const SolidMonthlySupportQuestion: React.FC<
  SolidMonthlySupportQuestionProps
> = ({ schema, spouseName }) => {
  const { t } = useTranslation();
  const { solidMonthlySupportPrefilled, solidMonthlySupportLoading } =
    useNsoMpdQuestionnaire();

  return (
    <NumberQuestion
      fieldName="solidMonthlySupport"
      schema={schema}
      question={t('How much solid monthly support has {{spouseName}} raised?', {
        spouseName,
      })}
      helperText={getSolidMonthlySupportHelperText(
        t,
        solidMonthlySupportLoading,
        solidMonthlySupportPrefilled,
      )}
      startAdornment={<CurrencyAdornment />}
      disabled={solidMonthlySupportLoading}
    />
  );
};
