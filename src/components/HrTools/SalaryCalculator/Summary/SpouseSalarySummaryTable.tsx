import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useFormatters } from 'src/components/HrTools/Shared/useFormatters';
import { usePayOptionText } from '../SalaryCalculation/NewStaffSpousePay/NewStaffSpousePay';
import { EffectiveSalaryCalculationQuery } from '../SalaryCalculatorContext/SalaryCalculation.generated';
import { useSalaryCalculator } from '../SalaryCalculatorContext/SalaryCalculatorContext';

interface SpouseSalarySummaryTableProps {
  /** The spouse's side of the approved salary request, already oriented to the user */
  effectiveCalculation: EffectiveSalaryCalculationQuery['salaryRequest'] | null;
}

/** The old and new salary summary for the spouse */
export const SpouseSalarySummaryTable: React.FC<
  SpouseSalarySummaryTableProps
> = ({ effectiveCalculation }) => {
  const { t } = useTranslation();
  const { hcmSpouse, newStaffSpouse, calculation } = useSalaryCalculator();
  const payOptionText = usePayOptionText();
  const spousePayOption = newStaffSpouse?.payOption;
  const { formatCurrency, formatFraction } = useFormatters();

  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableCell scope="col">
            {hcmSpouse?.staffInfo.preferredName}
          </TableCell>
          {effectiveCalculation && (
            <TableCell scope="col">{t('Old')}</TableCell>
          )}
          <TableCell scope="col">{t('New')}</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {newStaffSpouse && (
          <TableRow>
            <TableCell scope="row">{t('Pay')}</TableCell>
            {effectiveCalculation && <TableCell />}
            <TableCell>
              {spousePayOption && payOptionText[spousePayOption].label}
            </TableCell>
          </TableRow>
        )}
        <TableRow>
          <TableCell scope="row">{t('Requested Salary')}</TableCell>
          {effectiveCalculation && (
            <TableCell>
              {formatCurrency(effectiveCalculation.spouseSalary)}
            </TableCell>
          )}
          <TableCell>
            {formatCurrency(
              newStaffSpouse
                ? newStaffSpouse.salary
                : calculation?.spouseSalary,
            )}
          </TableCell>
        </TableRow>
        {/* A new staff spouse has no MHA on this request */}
        {!newStaffSpouse && (
          <TableRow>
            <TableCell scope="row">{t('MHA')}</TableCell>
            {effectiveCalculation && (
              <TableCell>
                {formatCurrency(effectiveCalculation.spouseMhaAmount)}
              </TableCell>
            )}
            <TableCell>
              {formatCurrency(calculation?.spouseMhaAmount)}
            </TableCell>
          </TableRow>
        )}
        <TableRow>
          <TableCell scope="row">{t('403(b) Contribution')}</TableCell>
          {effectiveCalculation && (
            <TableCell>
              {formatFraction(
                effectiveCalculation.spouseCalculations
                  ?.contributing403bFraction,
              )}
            </TableCell>
          )}
          <TableCell>
            {formatFraction(
              calculation?.spouseCalculations?.contributing403bFraction,
            )}
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell scope="row">{t('Max Allowable Salary')}</TableCell>
          {effectiveCalculation && (
            <TableCell>
              {formatCurrency(
                effectiveCalculation.spouseCalculations?.effectiveCap,
              )}
            </TableCell>
          )}
          <TableCell>
            {formatCurrency(calculation?.spouseCalculations?.effectiveCap)}
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
};
