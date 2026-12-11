import { useMemo } from 'react';
import { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useDeveloperBypass } from './useDeveloperBypass';
import { useHrToolsItemAccess } from './useHrToolsItemAccess';
import { useIneligibleByGroup } from './useIneligibleByGroup';
import { useNsGoalCalculatorAccess } from './useNsGoalCalculatorAccess';
import { useNsSalaryCalculatorAccess } from './useNsSalaryCalculatorAccess';
import { useNsoMpdQuestionnaireHidden } from './useNsoMpdQuestionnaireHidden';
import { NavItems } from './useReportNavItems';
import { useReportsDisabled } from './useReportsDisabled';

interface HrToolsItemFlags {
  reportsDisabled: boolean;
  hasNoStaffAccount: boolean;
  inAsrIneligibleGroup: boolean;
  inSalaryCalcIneligibleGroup: boolean;
  inMhaIneligibleGroup: boolean;
  inMpdGoalCalcIneligibleGroup: boolean;
  inPdsGoalCalcIneligibleGroup: boolean;
  inMpdSupervisorIneligibleGroup: boolean;
  inStaffAccountIneligibleGroup: boolean;
  canViewNewStaffCohorts: boolean;
  canUseNsGoalCalculator: boolean;
  canUseNsSalaryCalculator: boolean;
  hideQuestionnaire: boolean;
}

/** Every HR tool in menu order, each marked hidden when the user can't use it */
const buildHrToolsItems = (
  t: TFunction,
  flags: HrToolsItemFlags,
): NavItems[] => {
  const { reportsDisabled, hasNoStaffAccount } = flags;
  return [
    {
      id: 'salaryCalculator',
      title: t('Salary Calculation Form'),
      hideItem: reportsDisabled || flags.inSalaryCalcIneligibleGroup,
    },
    {
      id: 'staffSavingFund',
      title: t('Savings Fund Transfer'),
      hideItem:
        reportsDisabled ||
        hasNoStaffAccount ||
        flags.inStaffAccountIneligibleGroup,
    },
    {
      id: 'nsGoalCalculator',
      title: t('New Staff Goal Calculator'),
      hideItem: !flags.canUseNsGoalCalculator,
    },
    {
      id: 'nsSalaryCalculator',
      title: t('New Staff Salary Calculation Form'),
      hideItem: !flags.canUseNsSalaryCalculator,
    },
    {
      id: 'nsoMpdQuestionnaire',
      title: t('NSO MPD Questionnaire'),
      hideItem: flags.hideQuestionnaire,
    },
    {
      id: 'goalCalculator',
      title: t('MPD Goal Calculator'),
      hideItem: reportsDisabled || flags.inMpdGoalCalcIneligibleGroup,
    },
    {
      id: 'mpdGoalAdmin',
      title: t('MPD Goal Calculator Admin Table'),
      hideItem:
        reportsDisabled ||
        process.env.DISABLE_MPD_GOAL_ADMIN === 'true' ||
        !flags.canViewNewStaffCohorts,
    },
    {
      id: 'mhaCalculator',
      title: t('MHA Calculation Tool'),
      hideItem: reportsDisabled || flags.inMhaIneligibleGroup,
    },
    {
      id: 'additionalSalaryRequest',
      title: t('Additional Salary Request'),
      hideItem: reportsDisabled || flags.inAsrIneligibleGroup,
    },
    {
      id: 'pdsGoalCalculator',
      title: t('Paid with Designation Support Goal Calculator'),
      hideItem: reportsDisabled || flags.inPdsGoalCalcIneligibleGroup,
    },
    {
      id: 'partnerReminders',
      title: t('Ministry Partner Reminders'),
      hideItem: reportsDisabled || hasNoStaffAccount,
    },
    {
      id: 'mpdSupervisorReport',
      title: t('MPD Supervisor Report'),
      hideItem: reportsDisabled || flags.inMpdSupervisorIneligibleGroup,
    },
  ];
};

export function useHrToolsNavItems(): {
  items: NavItems[];
  loading: boolean;
} {
  const { t } = useTranslation();
  const {
    inAsrIneligibleGroup,
    inSalaryCalcIneligibleGroup,
    inMhaIneligibleGroup,
    inMpdGoalCalcIneligibleGroup,
    inPdsGoalCalcIneligibleGroup,
    inMpdSupervisorIneligibleGroup,
    inStaffAccountIneligibleGroup,
    canViewNewStaffCohorts,
    hasNoStaffAccount,
    userLoading,
  } = useIneligibleByGroup();
  const developerBypass = useDeveloperBypass();
  const { reportsDisabled } = useReportsDisabled();
  const { canUseNsGoalCalculator } = useNsGoalCalculatorAccess();
  const { canUseNsSalaryCalculator } = useNsSalaryCalculatorAccess();
  const canShowItem = useHrToolsItemAccess();

  const hideQuestionnaire = useNsoMpdQuestionnaireHidden();

  const items = useMemo(() => {
    if (userLoading) {
      return [];
    }

    return buildHrToolsItems(t, {
      reportsDisabled,
      hasNoStaffAccount,
      inAsrIneligibleGroup,
      inSalaryCalcIneligibleGroup,
      inMhaIneligibleGroup,
      inMpdGoalCalcIneligibleGroup,
      inPdsGoalCalcIneligibleGroup,
      inMpdSupervisorIneligibleGroup,
      inStaffAccountIneligibleGroup,
      canViewNewStaffCohorts,
      canUseNsGoalCalculator,
      canUseNsSalaryCalculator,
      hideQuestionnaire,
    })
      .filter((item) => developerBypass || !item.hideItem)
      .filter((item) => canShowItem(item.id));
  }, [
    t,
    inAsrIneligibleGroup,
    inSalaryCalcIneligibleGroup,
    inMhaIneligibleGroup,
    inMpdGoalCalcIneligibleGroup,
    inPdsGoalCalcIneligibleGroup,
    inMpdSupervisorIneligibleGroup,
    inStaffAccountIneligibleGroup,
    canViewNewStaffCohorts,
    canUseNsGoalCalculator,
    canUseNsSalaryCalculator,
    hideQuestionnaire,
    userLoading,
    hasNoStaffAccount,
    developerBypass,
    reportsDisabled,
    canShowItem,
  ]);

  return { items, loading: userLoading };
}
