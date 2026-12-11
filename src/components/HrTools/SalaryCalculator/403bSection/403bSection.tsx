import React from 'react';
import {
  CardContent,
  CardHeader,
  Link,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Typography,
} from '@mui/material';
import { Stack } from '@mui/system';
import { Trans, useTranslation } from 'react-i18next';
import { useFormatters } from 'src/components/HrTools/Shared/useFormatters';
import { useSalaryCalculator } from '../SalaryCalculatorContext/SalaryCalculatorContext';
import { EffectiveDateNote } from '../Shared/EffectiveDateNote';
import { StepCard, StepTableHead } from '../Shared/StepCard';

export const FourOhThreeBSection: React.FC = () => {
  const { t } = useTranslation();
  const { formatCurrency, formatFraction, formatPercentage } = useFormatters();
  const { hcmUser, hcmSpouse, newStaffSpouse, calculation } =
    useSalaryCalculator();

  const user = hcmUser?.fourOThreeB;
  const spouse = hcmSpouse?.fourOThreeB;
  // A new staff spouse has no current elections; the calculation uses their New Staff goal's rate
  const goalRateSpouse = !!spouse && !!newStaffSpouse;

  return (
    <Stack gap={4}>
      <StepCard>
        <CardHeader
          title={t('403(b) Retirement Contribution')}
          subheader={<EffectiveDateNote />}
        />
        <CardContent>
          <Typography variant="body1">
            <Trans t={t}>
              Please review your current contribution elections below. If you
              would like to make changes you may do so by logging into your{' '}
              <Link
                href="https://www.principal.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                Principal
              </Link>{' '}
              account. Please wait to complete your Salary Calculation Form
              until those changes are reflected here.
            </Trans>
          </Typography>

          <Table>
            <StepTableHead />
            <TableBody>
              <TableRow>
                <TableCell component="th" scope="row">
                  {t('Current Tax-Deferred Contribution Percent')}
                </TableCell>
                <TableCell>
                  {formatPercentage(
                    user?.currentTaxDeferredContributionPercentage,
                  )}
                </TableCell>
                {spouse && (
                  <TableCell>
                    {goalRateSpouse
                      ? '–'
                      : formatPercentage(
                          spouse.currentTaxDeferredContributionPercentage,
                        )}
                  </TableCell>
                )}
              </TableRow>
              <TableRow>
                <TableCell component="th" scope="row">
                  {t('Current Roth 403(b) Contribution Percent')}
                </TableCell>
                <TableCell>
                  {formatPercentage(user?.currentRothContributionPercentage)}
                </TableCell>
                {spouse && (
                  <TableCell>
                    {goalRateSpouse
                      ? '–'
                      : formatPercentage(
                          spouse.currentRothContributionPercentage,
                        )}
                  </TableCell>
                )}
              </TableRow>
              {goalRateSpouse && (
                <TableRow>
                  <TableCell component="th" scope="row">
                    {t('Total 403(b) Contribution Percent')}
                  </TableCell>
                  <TableCell>
                    {formatFraction(
                      calculation?.calculations.contributing403bFraction,
                    )}
                  </TableCell>
                  <TableCell>
                    {formatFraction(
                      calculation?.spouseCalculations?.contributing403bFraction,
                    )}
                    <Typography
                      variant="caption"
                      color="textSecondary"
                      display="block"
                    >
                      {t("From your spouse's New Staff goal")}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
              <TableRow>
                <TableCell component="th" scope="row">
                  {t('Maximum Contribution Limit')}
                </TableCell>
                <TableCell>
                  {formatCurrency(user?.maximumContributionLimit)}
                </TableCell>
                {spouse && (
                  <TableCell>
                    {formatCurrency(spouse.maximumContributionLimit)}
                  </TableCell>
                )}
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </StepCard>
    </Stack>
  );
};
