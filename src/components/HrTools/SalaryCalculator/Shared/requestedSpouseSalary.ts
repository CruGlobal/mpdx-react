import { SalaryCalculatorContextType } from '../SalaryCalculatorContext/SalaryCalculatorContext';

/**
 * The spouse's requested salary. A new staff spouse's comes from their pay
 * choice, because the request's spouseSalary is not set for them until submit.
 */
export const requestedSpouseSalary = (
  calculation: SalaryCalculatorContextType['calculation'],
  newStaffSpouse: SalaryCalculatorContextType['newStaffSpouse'],
) => (newStaffSpouse ? newStaffSpouse.salary : calculation?.spouseSalary);
