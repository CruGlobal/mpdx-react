import Loading from 'src/components/Loading';
import { UserTypeEnum } from 'src/graphql/types.generated';
import { useDeveloperBypass } from 'src/hooks/useDeveloperBypass';
import { useIneligibleByGroup } from 'src/hooks/useIneligibleByGroup';
import { LimitedAccess } from '../LimitedAccess/LimitedAccess';

export enum RequiredUserGroupEnum {
  Asr = 'asr',
  SalaryCalc = 'salaryCalc',
  Mha = 'mha',
  MpdGoalCalc = 'mpdGoalCalc',
  NsGoalCalc = 'nsGoalCalc',
  NsSalaryCalc = 'nsSalaryCalc',
  PdsGoalCalc = 'pdsGoalCalc',
  MpdSupervisor = 'mpdSupervisor',
  StaffAccount = 'staffAccount',
  NewStaffCohorts = 'newStaffCohorts',
}

export const isUsStaffLike = (user?: UserTypeEnum) =>
  user === UserTypeEnum.UsStaff || user === UserTypeEnum.HybridStaff;
export const isGlobalStaffLike = (user?: UserTypeEnum) =>
  user === UserTypeEnum.GlobalStaff || user === UserTypeEnum.HybridStaff;

interface UserTypeAccessProps {
  requiredUserType?: UserTypeEnum;
  requireStaffAccount?: boolean;
  requireUserGroups?: RequiredUserGroupEnum;
  children: React.ReactElement;
  alwaysAllow?: boolean;
}

export const UserTypeAccess: React.FC<UserTypeAccessProps> = ({
  requiredUserType = UserTypeEnum.UsStaff,
  requireStaffAccount,
  children,
  alwaysAllow,
  requireUserGroups,
}) => {
  const {
    inAsrIneligibleGroup,
    inSalaryCalcIneligibleGroup,
    inMhaIneligibleGroup,
    inMpdGoalCalcIneligibleGroup,
    inNsGoalCalcIneligibleGroup,
    inNsSalaryCalcIneligibleGroup,
    inPdsGoalCalcIneligibleGroup,
    inMpdSupervisorIneligibleGroup,
    inStaffAccountIneligibleGroup,
    canViewNewStaffCohorts,
    userType,
    hasNoStaffAccount,
    userPending,
    userError,
  } = useIneligibleByGroup();
  const developerBypass = useDeveloperBypass();

  const ineligibleByGroup: Record<RequiredUserGroupEnum, boolean> = {
    [RequiredUserGroupEnum.Asr]: inAsrIneligibleGroup,
    [RequiredUserGroupEnum.SalaryCalc]: inSalaryCalcIneligibleGroup,
    [RequiredUserGroupEnum.Mha]: inMhaIneligibleGroup,
    [RequiredUserGroupEnum.MpdGoalCalc]: inMpdGoalCalcIneligibleGroup,
    [RequiredUserGroupEnum.NsGoalCalc]: inNsGoalCalcIneligibleGroup,
    [RequiredUserGroupEnum.NsSalaryCalc]: inNsSalaryCalcIneligibleGroup,
    [RequiredUserGroupEnum.PdsGoalCalc]: inPdsGoalCalcIneligibleGroup,
    [RequiredUserGroupEnum.MpdSupervisor]: inMpdSupervisorIneligibleGroup,
    [RequiredUserGroupEnum.StaffAccount]: inStaffAccountIneligibleGroup,
    [RequiredUserGroupEnum.NewStaffCohorts]: !canViewNewStaffCohorts,
  };

  const meetsRequiredUserType =
    requiredUserType === UserTypeEnum.UsStaff
      ? isUsStaffLike(userType)
      : isGlobalStaffLike(userType);

  // Supervision comes from HR's supervisor list, not the user group
  const skipUserTypeCheck =
    requireUserGroups === RequiredUserGroupEnum.MpdSupervisor;

  const limitedAccess =
    (userType && !meetsRequiredUserType && !skipUserTypeCheck) ||
    (requireUserGroups && ineligibleByGroup[requireUserGroups]);

  // Once HCM is ready to go live and DISABLE_NEW_REPORTS is removed, we can remove the alwaysAllow prop
  if (alwaysAllow) {
    return children;
  }

  if (userError) {
    return <LimitedAccess userGroupError />;
  }

  if (userPending) {
    return <Loading loading />;
  }

  if (limitedAccess && !developerBypass) {
    return (
      <LimitedAccess
        noStaffAccount={
          requireUserGroups === RequiredUserGroupEnum.StaffAccount &&
          inStaffAccountIneligibleGroup
        }
        notSupervisor={
          requireUserGroups === RequiredUserGroupEnum.MpdSupervisor
        }
      />
    );
  }

  if (requireStaffAccount && hasNoStaffAccount) {
    return <LimitedAccess noStaffAccount />;
  }

  return children;
};
