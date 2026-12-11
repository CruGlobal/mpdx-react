import React from 'react';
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
import { useFormikContext } from 'formik';
import { useTranslation } from 'react-i18next';
import { PageEnum } from 'src/components/HrTools/Shared/CalculationReports/Shared/sharedTypes';
import { useLocale } from 'src/hooks/useLocale';
import { currencyFormat } from 'src/lib/intlFormat';
import { CompleteFormValues } from '../../AdditionalSalaryRequest';
import { useAdditionalSalaryRequest } from '../../Shared/AdditionalSalaryRequestContext';
import { AutosaveCustomTextField } from '../../Shared/AutoSave/AutosaveCustomTextField';
import { useCompleteFormCategories } from '../../Shared/useCompleteFormCategories';
import { useCurrentYearBackpayWindow } from '../../Shared/useCurrentYearBackpayWindow';
import { useSalaryCalculations } from '../../Shared/useSalaryCalculations';
import { StepCard } from '../../SharedComponents/StepCard';
import { CurrentYearBackpayNote } from './CurrentYearBackpayNote';

const noteId = 'current-year-backpay-note';
const noteFieldId = 'current-year-salary-not-received';

export const AdditionalSalaryRequest: React.FC = () => {
  const { t } = useTranslation();
  const locale = useLocale();
  const currency = 'USD';

  const { pageType } = useAdditionalSalaryRequest();
  const { values, initialValues, errors, submitCount } =
    useFormikContext<CompleteFormValues>();
  // The amount the form opened with, so the line stays for the visit
  const categories = useCompleteFormCategories(
    initialValues.nonCollegePrivateSchool,
  );

  const { total } = useSalaryCalculations({
    values,
  });
  // A new form starts at $0, so only flag that once the user tries to submit
  const totalError =
    (total > 0 || submitCount > 0) && errors.totalAdditionalSalaryRequested;

  const { blocked, leftover, mustMove } = useCurrentYearBackpayWindow(
    values.currentYearSalaryNotReceived,
  );
  // The row that gets the backpay window note, if the window is closed
  const noteKey = blocked ? 'currentYearSalaryNotReceived' : undefined;

  const fieldProps = (key: string, label: string) => {
    const hasNote = key === noteKey;
    return {
      // A leftover amount stays editable so it can be cleared
      disabled: hasNote && !leftover,
      ...(hasNote && { id: noteFieldId }),
      slotProps: {
        htmlInput: {
          'aria-label': label,
          // This replaces MUI's link to the helper text, so add back the id
          // MUI gives it for when an error shows
          ...(hasNote && {
            'aria-describedby': `${noteId} ${noteFieldId}-helper-text`,
          }),
        },
      },
    };
  };

  return (
    <StepCard
      sx={{
        '.MuiTableCell-head.MuiTableCell-root': {
          width: '25%',
        },
      }}
    >
      <CardHeader title={t('Additional Salary Request')} />
      <CardContent>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold', width: '70%' }}>
                {t('Category')}
              </TableCell>
              <TableCell sx={{ fontWeight: 'bold', width: '30%' }}>
                {t('Amount')}
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {categories.map(({ key, label, description }) => (
              <TableRow key={key}>
                <TableCell sx={{ width: '70%' }}>
                  <Typography>{label}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {description}
                  </Typography>
                </TableCell>

                <TableCell sx={{ width: '30%' }}>
                  {pageType === PageEnum.View ? (
                    currencyFormat(Number(values[key]) || 0, currency, locale)
                  ) : (
                    <>
                      <AutosaveCustomTextField
                        fullWidth
                        size="small"
                        variant="outlined"
                        fieldName={key as keyof CompleteFormValues}
                        placeholder={currencyFormat(0, currency, locale)}
                        {...fieldProps(key, label)}
                      />
                      {key === noteKey && (
                        <CurrentYearBackpayNote
                          id={noteId}
                          mustMove={mustMove}
                        />
                      )}
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
            <TableRow sx={{ '& td': { borderBottom: 'none' } }}>
              <TableCell sx={{ width: '70%', fontWeight: 'bold' }} scope="row">
                {t('Total Additional Salary Requested')}
              </TableCell>
              <TableCell
                sx={{
                  width: '30%',
                  fontWeight: 'bold',
                  outline: totalError ? '2px solid red' : 'none',
                }}
                data-testid="total-amount"
              >
                {currencyFormat(total, currency, locale)}
                {totalError && (
                  <Typography variant="body2" color="error">
                    {totalError}
                  </Typography>
                )}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </StepCard>
  );
};
