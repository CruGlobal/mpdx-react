import React from 'react';
import InfoIcon from '@mui/icons-material/Info';
import {
  Grid,
  IconButton,
  Link,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import { Trans, useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { useGoalCalculator } from 'src/components/HrTools/GoalCalculator/Shared/GoalCalculatorContext';
import {
  CurrencyAdornment,
  PercentageAdornment,
} from 'src/components/HrTools/Shared/Adornments';
import { AutosaveTextField } from '../../Autosave/AutosaveTextField';
import { useSaveField } from '../../Autosave/useSaveField';
import { Contribution403bHelperPanel } from '../InformationHelperPanel/Contribution403bHelperPanel';

// Generic HR Hub payslips page, with no person id so it works for everyone
export const hrHubPayslipsLink =
  'https://hr-icahjb.fa.ocs.oraclecloud.com/fscmUI/redwood/payslips/payslips/launch';

interface InformationCategoryFinancialFormProps {
  schema: yup.Schema;
  isSpouse?: boolean;
}

const FinancialFormIntro: React.FC<{ isSpouse?: boolean }> = ({ isSpouse }) => {
  const { t } = useTranslation();

  return (
    <>
      <Typography variant="h6" gutterBottom>
        {isSpouse
          ? t("Spouse's Financial Information")
          : t('Financial Information')}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        {isSpouse
          ? t('Review spouse financial details and settings here.')
          : t('Review your financial details and settings here.')}
      </Typography>
      <Typography variant="body2" sx={{ mb: 3 }}>
        {isSpouse ? (
          <Trans t={t}>
            Find these amounts on your{' '}
            <Link
              href={hrHubPayslipsLink}
              target="_blank"
              rel="noopener noreferrer"
            >
              spouse&apos;s payslip in the HR Hub
            </Link>
            .
          </Trans>
        ) : (
          <Trans t={t}>
            Find these amounts on your{' '}
            <Link
              href={hrHubPayslipsLink}
              target="_blank"
              rel="noopener noreferrer"
            >
              payslip in the HR Hub
            </Link>
            .
          </Trans>
        )}
      </Typography>
    </>
  );
};

export const InformationCategoryFinancialForm: React.FC<
  InformationCategoryFinancialFormProps
> = ({ schema, isSpouse }) => {
  const { t } = useTranslation();
  const {
    setRightPanelContent,
    goalCalculationResult: { data },
    isReadOnly,
  } = useGoalCalculator();

  const saveField = useSaveField();
  const secaField = isSpouse ? 'spouseSecaExempt' : 'secaExempt';

  return (
    <>
      <FinancialFormIntro isSpouse={isSpouse} />
      <Grid container spacing={3}>
        <Grid size={12}>
          <AutosaveTextField
            fieldName={
              isSpouse ? 'spouseNetPaycheckAmount' : 'netPaycheckAmount'
            }
            schema={schema}
            label={
              isSpouse
                ? t('Spouse Net Payment Per Paycheck')
                : t('Net Payment Per Paycheck')
            }
            type="number"
            inputProps={{ min: 0, step: 0.01 }}
            InputProps={{
              startAdornment: <CurrencyAdornment />,
            }}
          />
        </Grid>

        <Grid size={12}>
          <AutosaveTextField
            fieldName={isSpouse ? 'spouseTaxesPercentage' : 'taxesPercentage'}
            schema={schema}
            label={isSpouse ? t('Spouse Taxes') : t('Taxes')}
            type="number"
            inputProps={{ min: 0, max: 100, step: 1 }}
            InputProps={{
              endAdornment: <PercentageAdornment />,
            }}
          />
        </Grid>

        <Grid size={12}>
          <TextField
            value={data?.goalCalculation[secaField]?.toString() ?? ''}
            onChange={(event) => {
              saveField({ [secaField]: event.target.value === 'true' });
            }}
            fullWidth
            size="small"
            select
            disabled={!data || isReadOnly}
            label={
              isSpouse
                ? t('Spouse SECA (Social Security) Status')
                : t('SECA (Social Security) Status')
            }
          >
            <MenuItem value="false">{t('Non-Exempt')}</MenuItem>
            <MenuItem value="true">{t('Exempt')}</MenuItem>
          </TextField>
        </Grid>

        <Grid size={12}>
          <AutosaveTextField
            fieldName={
              isSpouse
                ? 'spouseRothContributionPercentage'
                : 'rothContributionPercentage'
            }
            schema={schema}
            label={
              isSpouse
                ? t('Spouse Roth 403(b) Contributions')
                : t('Roth 403(b) Contributions')
            }
            type="number"
            inputProps={{ min: 0, max: 100, step: 1 }}
            InputProps={{
              endAdornment: (
                <>
                  <PercentageAdornment />
                  <IconButton
                    onClick={() =>
                      setRightPanelContent(<Contribution403bHelperPanel />)
                    }
                  >
                    <InfoIcon />
                  </IconButton>
                </>
              ),
            }}
          />
        </Grid>

        <Grid size={12}>
          <AutosaveTextField
            fieldName={
              isSpouse
                ? 'spouseTraditionalContributionPercentage'
                : 'traditionalContributionPercentage'
            }
            schema={schema}
            label={
              isSpouse
                ? t('Spouse Traditional 403(b) Contributions')
                : t('Traditional 403(b) Contributions')
            }
            type="number"
            inputProps={{ min: 0, max: 100, step: 1 }}
            InputProps={{
              endAdornment: (
                <>
                  <PercentageAdornment />
                  <IconButton
                    onClick={() =>
                      setRightPanelContent(<Contribution403bHelperPanel />)
                    }
                  >
                    <InfoIcon />
                  </IconButton>
                </>
              ),
            }}
          />
        </Grid>

        <Grid size={12}>
          <AutosaveTextField
            fieldName={isSpouse ? 'spouseMhaAmount' : 'mhaAmount'}
            schema={schema}
            label={
              isSpouse
                ? t('Spouse Housing Allowance (MHA) Per Paycheck')
                : t('Housing Allowance (MHA) Per Paycheck')
            }
            type="number"
            inputProps={{ min: 0, step: 1 }}
            InputProps={{
              startAdornment: <CurrencyAdornment />,
            }}
          />
        </Grid>
      </Grid>
    </>
  );
};
