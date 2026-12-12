import React from 'react';
import { TableCell } from '@mui/material';
import { useSalaryCalculator } from '../SalaryCalculatorContext/SalaryCalculatorContext';

/**
 * A spouse cell for a value a new staff spouse does not have on this request,
 * like MHA or current 403(b) elections. Their 403(b) rate comes from their
 * New Staff goal (line 13c). Shows a dash for a new staff spouse.
 */
export const NewStaffSpouseCell: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { newStaffSpouse } = useSalaryCalculator();

  return <TableCell>{newStaffSpouse ? '–' : children}</TableCell>;
};
