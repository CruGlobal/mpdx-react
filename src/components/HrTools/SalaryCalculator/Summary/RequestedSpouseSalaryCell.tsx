import React from 'react';
import { TableCell } from '@mui/material';
import { useFormatters } from 'src/components/HrTools/Shared/useFormatters';
import { useSalaryCalculator } from '../SalaryCalculatorContext/SalaryCalculatorContext';
import { requestedSpouseSalary } from '../Shared/requestedSpouseSalary';

/** The spouse's requested salary cell (line 10) */
export const RequestedSpouseSalaryCell: React.FC = () => {
  const { calculation, newStaffSpouse } = useSalaryCalculator();
  const { formatCurrency } = useFormatters();

  return (
    <TableCell>
      {formatCurrency(requestedSpouseSalary(calculation, newStaffSpouse))}
    </TableCell>
  );
};
