import { SalaryRequestStatusEnum } from 'src/graphql/types.generated';
import { SalaryCalculatorContextType } from '../SalaryCalculatorContext/SalaryCalculatorContext';

const editableStatuses: Array<SalaryRequestStatusEnum | undefined> = [
  SalaryRequestStatusEnum.InProgress,
  SalaryRequestStatusEnum.ActionRequired,
];

/**
 * The spouse's requested salary. While the request can still be edited, a new
 * staff spouse's comes from their pay choice, because the API saves
 * spouseSalary from it only on submit. Once sent, the saved amount is what was
 * requested.
 */
export const requestedSpouseSalary = (
  calculation: SalaryCalculatorContextType['calculation'],
  newStaffSpouse: SalaryCalculatorContextType['newStaffSpouse'],
) =>
  newStaffSpouse && editableStatuses.includes(calculation?.status)
    ? newStaffSpouse.salary
    : calculation?.spouseSalary;
