import { TFunction } from 'react-i18next';
import { NewStaffQuestionnaire } from '../Shared/NsoMpdQuestionnaireContext';
import { solidMonthlySupportFollowsReport } from '../Shared/helpers/solidMonthlySupportFollowsReport';
import { SummaryRow } from './SummarySection';

type FormatMoney = (value?: number | null) => string | null;

/**
 * The financial rows only a household with a senior staff spouse is asked. Once the questionnaire is
 * read-only, solid monthly support notes when an MPD coach changed the goal's amount, since the row
 * still shows the staff answer.
 */
export const getSpouseSeniorStaffRows = (
  questionnaire: NewStaffQuestionnaire,
  t: TFunction,
  formatMoney: FormatMoney,
  readOnly: boolean,
): SummaryRow[] => {
  const {
    spouseRequestedAnnualSalary,
    spouseContribution403bPercentage,
    spouseMhaAmount,
    solidMonthlySupport,
    solidMonthlySupportOverridden,
    staffConferenceTransfer,
    accountTransfers,
  } = questionnaire ?? {};

  return [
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
      label: t('Solid monthly support raised'),
      value: solidMonthlySupportFollowsReport(questionnaire)
        ? t('From the 14 Month Report')
        : formatMoney(solidMonthlySupport),
      note:
        readOnly && solidMonthlySupportOverridden
          ? t('Your MPD coach updated this amount.')
          : undefined,
    },
    {
      label: t('Household staff conference monthly set-aside'),
      value: formatMoney(staffConferenceTransfer),
    },
    {
      label: t('Household monthly account transfers'),
      value: formatMoney(accountTransfers),
    },
  ];
};
