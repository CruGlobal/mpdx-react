import { useCallback } from 'react';
import { isUsStaffLike } from 'src/components/Shared/UserTypeAccess/UserTypeAccess';
import { useDeveloperBypass } from './useDeveloperBypass';
import { useIneligibleByGroup } from './useIneligibleByGroup';
import { useRequiredSession } from './useRequiredSession';

/** Returns a check for whether the user's type and session allow an HR Tools nav item. */
export function useHrToolsItemAccess(): (id: string) => boolean {
  const { userType } = useIneligibleByGroup();
  const developerBypass = useDeveloperBypass();
  const { impersonating, isImpersonatorDeveloper } = useRequiredSession();
  // Non-developer impersonators must never see the supervisor report (MPDX-10066).
  // Applied outside the developerBypass filter because session.developer reflects
  // the impersonated user, not the impersonator.
  const blockedImpersonation = !!impersonating && !isImpersonatorDeveloper;
  // Outside US/Hybrid staff, supervisors get only the supervisor report
  const supervisorReportOnly = !isUsStaffLike(userType) && !developerBypass;

  return useCallback(
    (id: string) =>
      id === 'mpdSupervisorReport'
        ? !blockedImpersonation
        : !supervisorReportOnly,
    [blockedImpersonation, supervisorReportOnly],
  );
}
