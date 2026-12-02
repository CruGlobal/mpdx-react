import React, { useMemo } from 'react';
import { Alert, AlertTitle, Link } from '@mui/material';
import { TFunction, Trans, useTranslation } from 'react-i18next';
import * as yup from 'yup';
import {
  CurrencyAdornment,
  PercentageAdornment,
} from 'src/components/HrTools/Shared/Adornments';
import { NewStaffQuestionnaireVariantEnum } from 'src/graphql/types.generated';
import { percentage } from 'src/lib/yupHelpers';
import { useNsoMpdQuestionnaire } from '../Shared/NsoMpdQuestionnaireContext';
import { NumberQuestion } from '../Shared/NumberQuestion';
import { getAmountSchema } from '../Shared/helpers/getAmountSchema';
import { getWholeNumberSchema } from '../Shared/helpers/getWholeNumberSchema';

// Staff Web's paycheck history page, where staff find the requested salary
const STAFF_WEB_PAYCHECK_HISTORY_URL =
  'https://staffweb.workvivo.us/spaces/115360/pages/home--8';

export const getVariantQuestionsSchema = (t: TFunction) =>
  yup.object({
    healthcareDependentsCount: getWholeNumberSchema(
      t,
      t('Please enter a number of dependents, or 0 if you have none.'),
    ),
    spouseRequestedAnnualSalary: getAmountSchema(t),
    spouseContribution403bPercentage: percentage(
      t('403(b) contribution percentage'),
      t,
    )
      .lessThan(100, t('403(b) contribution percentage must be less than 100%'))
      .required(t('Please enter a percentage, or 0 if you contribute none.')),
    spouseMhaAmount: getAmountSchema(t),
    solidMonthlySupport: getAmountSchema(t),
    staffConferenceTransfer: getAmountSchema(t),
    accountTransfers: getAmountSchema(t),
  });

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

export const VariantQuestions: React.FC = () => {
  const { t } = useTranslation();

  const schema = useMemo(() => getVariantQuestionsSchema(t), [t]);

  const {
    questionnaire,
    solidMonthlySupportPrefilled,
    solidMonthlySupportLoading,
  } = useNsoMpdQuestionnaire();
  const { spouseFirstName, variant } = questionnaire ?? {};
  const spouseName = spouseFirstName || t('your spouse');

  return (
    <>
      {variant === NewStaffQuestionnaireVariantEnum.Sosa && (
        <NumberQuestion
          fieldName="healthcareDependentsCount"
          schema={schema}
          question={t(
            'How many total dependents would you like to cover by your Cru healthcare?',
          )}
          helperText={t(
            'Include your spouse as a dependent along with any unborn children and in process adoptions.',
          )}
        />
      )}

      {variant === NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff && (
        <>
          <Alert severity="info">
            <AlertTitle>
              {spouseFirstName
                ? t('{{spouseName}} is already senior staff', { spouseName })
                : t('Your spouse is already senior staff')}
            </AlertTitle>
            {t(
              "Because you're married or engaged to senior staff, we need {{spouseName}}'s current senior staff salary and benefits. Answer the questions below for {{spouseName}}.",
              { spouseName },
            )}
          </Alert>
          <NumberQuestion
            fieldName="spouseRequestedAnnualSalary"
            schema={schema}
            question={t(
              "What is {{spouseName}}'s current requested annual salary?",
              { spouseName },
            )}
            helperText={
              <Trans t={t} values={{ spouseName }} parent="span">
                Requested salary is the same as net salary or take-home pay. You
                can find {{ spouseName }}&apos;s requested annual salary on
                their{' '}
                <Link
                  href={STAFF_WEB_PAYCHECK_HISTORY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  pay stubs
                </Link>
                . Round to the nearest dollar.
              </Trans>
            }
            startAdornment={<CurrencyAdornment />}
          />
          <NumberQuestion
            fieldName="spouseContribution403bPercentage"
            schema={schema}
            question={t(
              "What is {{spouseName}}'s 403(b) contribution percentage?",
              { spouseName },
            )}
            helperText={t(
              'Enter a percentage greater than or equal to 0 and less than 100.',
            )}
            endAdornment={<PercentageAdornment />}
          />
          <NumberQuestion
            fieldName="spouseMhaAmount"
            schema={schema}
            question={t(
              "What is {{spouseName}}'s current annual requested MHA?",
              {
                spouseName,
              },
            )}
            helperText={t(
              'Please enter zero if {{spouseName}} has not requested MHA.',
              { spouseName },
            )}
            startAdornment={<CurrencyAdornment />}
          />
          <NumberQuestion
            fieldName="solidMonthlySupport"
            schema={schema}
            question={t(
              'How much solid monthly support has {{spouseName}} raised?',
              { spouseName },
            )}
            helperText={getSolidMonthlySupportHelperText(
              t,
              solidMonthlySupportLoading,
              solidMonthlySupportPrefilled,
            )}
            startAdornment={<CurrencyAdornment />}
            disabled={solidMonthlySupportLoading}
          />
          <NumberQuestion
            fieldName="staffConferenceTransfer"
            schema={schema}
            question={t(
              'How much does {{spouseName}} set aside automatically each month for biannual staff conference?',
              { spouseName },
            )}
            helperText={t(
              'Please enter zero if {{spouseName}} does not have a monthly amount taken out of their staff account for staff conference.',
              { spouseName },
            )}
            startAdornment={<CurrencyAdornment />}
          />
          <NumberQuestion
            fieldName="accountTransfers"
            schema={schema}
            question={t(
              'How much does {{spouseName}} transfer in giving to other staff each month from their staff account?',
              { spouseName },
            )}
            helperText={t(
              'Please enter zero if {{spouseName}} does not transfer money from their staff account each month as giving to other staff.',
              { spouseName },
            )}
            startAdornment={<CurrencyAdornment />}
          />
        </>
      )}
    </>
  );
};
