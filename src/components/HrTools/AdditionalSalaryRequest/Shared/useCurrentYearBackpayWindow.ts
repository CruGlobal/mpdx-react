import { useAdditionalSalaryRequest } from './AdditionalSalaryRequestContext';

// From 12/29 through February the API turns off current-year backpay.
// `blocked` is the window itself, `leftover` means the saved request still
// holds a current-year amount, and `mustMove` means the typed value is not $0.
export const useCurrentYearBackpayWindow = (
  value: string | number | null | undefined,
) => {
  const { requestData } = useAdditionalSalaryRequest();
  const request = requestData?.latestAdditionalSalaryRequest;
  const blocked = request?.currentYearBackpayAllowed === false;
  // Judged by the saved amount so the field does not lock while typing
  const leftover = blocked && !!request?.currentYearSalaryNotReceived;
  const mustMove = blocked && !!Number(value);
  return { blocked, leftover, mustMove };
};
