import { useMemo } from 'react';
import { TFunction, useTranslation } from 'react-i18next';
import { NewStaffQuestionnaireVariantEnum } from 'src/graphql/types.generated';
import { useLocale } from 'src/hooks/useLocale';
import { getLocalizedAge } from 'src/lib/functions/getLocalizedAge';
import { getLocalizedMinistryName } from 'src/lib/functions/getLocalizedMinistryName';
import { getLocalizedNsoHousing } from 'src/lib/functions/getLocalizedNsoHousing';
import { getLocalizedNsoSessions } from 'src/lib/functions/getLocalizedNsoSessions';
import { getLocalizedRole } from 'src/lib/functions/getLocalizedRole';
import { currencyFormat } from 'src/lib/intlFormat';
import { NsoMpdQuestionnaireStepEnum } from '../NsoMpdQuestionnaireHelper';
import { useNsoMpdQuestionnaire } from '../Shared/NsoMpdQuestionnaireContext';
import { getFamilyStatusLabel } from '../Shared/helpers/getFamilyStatusLabel';
import { SummaryRow } from './SummarySection';

export interface SummarySectionData {
  title: string;
  step: NsoMpdQuestionnaireStepEnum;
  rows: SummaryRow[];
}

const formatText = (value?: string | null): string | null => value || null;
const formatNumber = (value?: number | null): string | null =>
  value === undefined || value === null ? null : value.toString();

/** The childcare row, listed only when the household's training offers childcare. */
const childcareRows = (
  t: TFunction,
  childcareOffered?: boolean,
  childcareChildrenCount?: number | null,
): SummaryRow[] =>
  childcareOffered
    ? [
        {
          label: t('Childcare children'),
          value: formatNumber(childcareChildrenCount),
        },
      ]
    : [];

/**
 * Resolves the loaded questionnaire into the four read-only Summary sections, formatting each
 * answer for display. Every field the user was asked is listed even when unanswered (its `value` is
 * left `null` so {@link SummarySection} can render a placeholder), letting the user see what they
 * still need to complete. Variant-dependent fields only apply to the relevant variants.
 */
export const useSummarySections = (): SummarySectionData[] => {
  const { t } = useTranslation();
  const locale = useLocale();
  const { questionnaire, hasSpouse } = useNsoMpdQuestionnaire();

  return useMemo<SummarySectionData[]>(() => {
    const {
      firstName,
      lastName,
      maritalStatus,
      variant,
      age,
      tenure,
      address,
      phoneNumber,
      spousePhoneNumber,
      spouseFirstName,
      spouseAge,
      spouseTenure,
      ministryName,
      ministryLocation,
      geographicLocation,
      assignmentType,
      studentLoanMonthlyPayment,
      carLoanMonthlyPayment,
      creditCardDebtMonthlyPayment,
      healthcareDependentsCount,
      spouseRequestedAnnualSalary,
      spouseContribution403bPercentage,
      spouseMhaAmount,
      staffConferenceTransfer,
      accountTransfers,
      nsoHousing,
      nsoSessions,
      nsoSpecialNeedsSupportReceived,
      childcareChildrenCount,
      childcareOffered,
    } = questionnaire ?? {};

    const formatMoney = (value?: number | null): string | null =>
      value === undefined || value === null
        ? null
        : currencyFormat(value, 'USD', locale);

    const assignmentTypeLabel = getLocalizedRole(t, assignmentType) || null;

    const familyStatus = getFamilyStatusLabel(t, maritalStatus);

    // Gate variant/spouse-dependent rows
    const isSosa = variant === NewStaffQuestionnaireVariantEnum.Sosa;
    const isSpouseSeniorStaff =
      variant === NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff;

    const sections: SummarySectionData[] = [
      {
        title: t('Personal Information'),
        step: NsoMpdQuestionnaireStepEnum.PersonalInformation,
        rows: [
          {
            label: t('Name'),
            value: [firstName, lastName].filter(Boolean).join(' ') || null,
          },
          { label: t('Family status'), value: familyStatus },
          { label: t('Age'), value: age ? getLocalizedAge(t, age) : null },
          { label: t('Tenure'), value: formatNumber(tenure) },
          { label: t('Address'), value: formatText(address) },
          { label: t('Cell phone'), value: formatText(phoneNumber) },
          ...(hasSpouse
            ? [
                {
                  label: t('Spouse name'),
                  value:
                    [spouseFirstName, lastName].filter(Boolean).join(' ') ||
                    null,
                },
                {
                  label: t('Spouse age'),
                  value: spouseAge ? getLocalizedAge(t, spouseAge) : null,
                },
                {
                  label: t('Spouse tenure'),
                  value: formatNumber(spouseTenure),
                },
                {
                  label: t('Spouse cell phone'),
                  value: formatText(spousePhoneNumber),
                },
              ]
            : []),
        ],
      },
      {
        title: t('Ministry Information'),
        step: NsoMpdQuestionnaireStepEnum.MinistryInformation,
        rows: [
          {
            label: t('Ministry'),
            value: formatText(getLocalizedMinistryName(t, ministryName)),
          },
          { label: t('Location'), value: formatText(ministryLocation) },
          { label: t('Nearby city'), value: formatText(geographicLocation) },
          { label: t('Assignment type'), value: assignmentTypeLabel },
        ],
      },
      {
        title: t('Financial Information'),
        step: NsoMpdQuestionnaireStepEnum.FinancialInformation,
        rows: [
          ...(isSosa
            ? [
                {
                  label: t('Healthcare dependents'),
                  value: formatNumber(healthcareDependentsCount),
                },
              ]
            : []),
          ...(isSpouseSeniorStaff
            ? [
                {
                  label: t("Spouse's requested annual salary"),
                  value: formatMoney(spouseRequestedAnnualSalary),
                },
                {
                  label: t("Spouse's 403(b) contribution"),
                  value:
                    spouseContribution403bPercentage === undefined ||
                    spouseContribution403bPercentage === null
                      ? null
                      : `${spouseContribution403bPercentage}%`,
                },
                {
                  label: t("Spouse's annual requested MHA"),
                  value: formatMoney(spouseMhaAmount),
                },
                {
                  label: t('Household staff conference monthly set-aside'),
                  value: formatMoney(staffConferenceTransfer),
                },
                {
                  label: t('Household monthly account transfers'),
                  value: formatMoney(accountTransfers),
                },
              ]
            : []),
          {
            label: t('Student loan monthly payment'),
            value: formatMoney(studentLoanMonthlyPayment),
          },
          {
            label: t('Car loan monthly payment'),
            value: formatMoney(carLoanMonthlyPayment),
          },
          {
            label: t('Credit card monthly payment'),
            value: formatMoney(creditCardDebtMonthlyPayment),
          },
        ],
      },
      {
        title: t('NSO Information'),
        step: NsoMpdQuestionnaireStepEnum.NsoInformation,
        rows: [
          {
            label: t('NSO housing'),
            value: nsoHousing ? getLocalizedNsoHousing(t, nsoHousing) : null,
          },
          {
            label: t('Sessions'),
            value: nsoSessions ? getLocalizedNsoSessions(t, nsoSessions) : null,
          },
          {
            label: t('Special needs support received'),
            value: formatMoney(nsoSpecialNeedsSupportReceived),
          },
          ...childcareRows(t, childcareOffered, childcareChildrenCount),
        ],
      },
    ];

    // Personal Information is a read-only review step; every other section's rows are
    // user-enterable and required, so an empty one should be flagged in the Summary.
    return sections.map((section) =>
      section.step === NsoMpdQuestionnaireStepEnum.PersonalInformation
        ? section
        : {
            ...section,
            rows: section.rows.map((row) => ({ ...row, required: true })),
          },
    );
  }, [questionnaire, hasSpouse, t, locale]);
};
