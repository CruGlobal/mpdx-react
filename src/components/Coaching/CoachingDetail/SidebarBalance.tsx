import React from 'react';
import { Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useLocale } from 'src/hooks/useLocale';
import { currencyFormat } from 'src/lib/intlFormat';
import {
  LoadAccountListCoachingDetailQuery,
  LoadCoachingDetailQuery,
} from './LoadCoachingDetail.generated';
import { SectionHeaderText } from './styledComponents/styledComponents';

interface SidebarBalanceProps {
  hasNoAccountBalance?: boolean;
  balanceLoading?: boolean;
  accountListData:
    | LoadCoachingDetailQuery['coachingAccountList']
    | LoadAccountListCoachingDetailQuery['accountList']
    | undefined;
}

export const SidebarBalance: React.FC<SidebarBalanceProps> = ({
  hasNoAccountBalance,
  balanceLoading,
  accountListData,
}) => {
  const { t } = useTranslation();
  const locale = useLocale();

  const showAmounts = !hasNoAccountBalance && !balanceLoading;
  const savingsFundBalance = showAmounts
    ? accountListData?.savingsFundBalance
    : null;

  return (
    <>
      <SectionHeaderText variant="h5" data-testid="Balance">
        {t('Balance:')}{' '}
        {accountListData &&
          showAmounts &&
          currencyFormat(
            accountListData.balance,
            accountListData.currency,
            locale,
          )}
      </SectionHeaderText>
      {/* SAA's Staff Savings Fund is in USD, whatever the list's currency. */}
      {typeof savingsFundBalance === 'number' && (
        <Typography data-testid="SavingsFundBalance">
          {t('Staff Savings Fund:')}{' '}
          {currencyFormat(savingsFundBalance, 'USD', locale)}
        </Typography>
      )}
      {hasNoAccountBalance && (
        <Typography>
          {t(
            'Your designation is not connected to a staff account, so there is no account balance to show.',
          )}
        </Typography>
      )}
    </>
  );
};
