import { useSalaryCalculator } from '../../SalaryCalculatorContext/SalaryCalculatorContext';

/**
 * The salary calculator as the MHA request sees it. A new staff spouse has
 * no MHA on this request, so they are left out as if there were no spouse.
 */
export const useMhaCalculator = () => {
  const { calculation, hcmUser, hcmSpouse, hasSpouse, newStaffSpouse } =
    useSalaryCalculator();
  const hasMhaSpouse = hasSpouse && !newStaffSpouse;

  return {
    calculation,
    hcmUser,
    hcmSpouse: hasMhaSpouse ? hcmSpouse : null,
    hasSpouse: hasMhaSpouse,
  };
};
