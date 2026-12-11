import {
  CardContent,
  CardHeader,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useFormatters } from 'src/components/HrTools/Shared/useFormatters';
import { usePayOptionText } from '../SalaryCalculation/NewStaffSpousePay/NewStaffSpousePay';
import { useEffectiveSalaryCalculationQuery } from '../SalaryCalculatorContext/SalaryCalculation.generated';
import { useSalaryCalculator } from '../SalaryCalculatorContext/SalaryCalculatorContext';
import { StepCard } from '../Shared/StepCard';
import { orientSalaryRequest } from '../Shared/orientSalaryRequest';

export const SalarySummaryCard: React.FC = () => {
  const { t } = useTranslation();
  const { hcmUser, hcmSpouse, newStaffSpouse, calculation } =
    useSalaryCalculator();
  const payOptionText = usePayOptionText();
  const spousePayOption = newStaffSpouse?.payOption;
  const { data: effectiveData } = useEffectiveSalaryCalculationQuery();
  const effectiveCalculation = orientSalaryRequest(
    effectiveData?.salaryRequest,
    hcmUser?.staffInfo.personNumber,
  );
  const { formatCurrency, formatFraction } = useFormatters();

  return (
    <StepCard
      sx={{
        '.MuiTableCell-head.MuiTableCell-root': {
          // Make sure that both tables' headers line up
          width: '25%',
        },
      }}
    >
      <CardHeader title={t('New Salary Calculation Summary')} />
      <CardContent>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell scope="col">
                {hcmUser?.staffInfo.preferredName}
              </TableCell>
              {effectiveCalculation && (
                <TableCell scope="col">{t('Old')}</TableCell>
              )}
              <TableCell scope="col">{t('New')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableCell scope="row">{t('Requested Salary')}</TableCell>
              {effectiveCalculation && (
                <TableCell>
                  {formatCurrency(effectiveCalculation.salary)}
                </TableCell>
              )}
              <TableCell>{formatCurrency(calculation?.salary)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell scope="row">{t('MHA')}</TableCell>
              {effectiveCalculation && (
                <TableCell>
                  {formatCurrency(effectiveCalculation.mhaAmount)}
                </TableCell>
              )}
              <TableCell>{formatCurrency(calculation?.mhaAmount)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell scope="row">{t('403(b) Contribution')}</TableCell>
              {effectiveCalculation && (
                <TableCell>
                  {formatFraction(
                    effectiveCalculation.calculations.contributing403bFraction,
                  )}
                </TableCell>
              )}
              <TableCell>
                {formatFraction(
                  calculation?.calculations?.contributing403bFraction,
                )}
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell scope="row">{t('Max Allowable Salary')}</TableCell>
              {effectiveCalculation && (
                <TableCell>
                  {formatCurrency(
                    effectiveCalculation.calculations.effectiveCap,
                  )}
                </TableCell>
              )}
              <TableCell>
                {formatCurrency(calculation?.calculations.effectiveCap)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>

        {newStaffSpouse?.delayedPayroll && (
          <Typography variant="body1">
            {t(
              'Your spouse is on Delayed Payroll, so they are paid $0 until HR hires them. Until then, this request counts you as single.',
            )}
          </Typography>
        )}

        {hcmSpouse && (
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
                  {formatCurrency(
                    calculation?.spouseCalculations?.effectiveCap,
                  )}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        )}
      </CardContent>
    </StepCard>
  );
};
