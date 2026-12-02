import React from 'react';
import { ThemeProvider } from '@emotion/react';
import { gqlMock } from '__tests__/util/graphqlMocking';
import { render } from '__tests__/util/testingLibraryReactMock';
import theme from 'src/theme';
import { AccountListTypeEnum } from './CoachingDetail';
import {
  LoadAccountListCoachingDetailDocument,
  LoadAccountListCoachingDetailQuery,
  LoadAccountListCoachingDetailQueryVariables,
  LoadCoachingDetailDocument,
  LoadCoachingDetailQuery,
  LoadCoachingDetailQueryVariables,
} from './LoadCoachingDetail.generated';
import { SidebarBalance } from './SidebarBalance';

interface TestComponentProps {
  accountListType: AccountListTypeEnum;
  savingsFundBalance: number | null;
  hasNoAccountBalance?: boolean;
  balanceLoading?: boolean;
}

const accountListId = 'account-list-1';

const TestComponent: React.FC<TestComponentProps> = ({
  accountListType,
  savingsFundBalance,
  hasNoAccountBalance,
  balanceLoading,
}) => {
  const mocks = { balance: 1000, currency: 'USD', savingsFundBalance };
  const accountListData =
    accountListType === AccountListTypeEnum.Coaching
      ? gqlMock<LoadCoachingDetailQuery, LoadCoachingDetailQueryVariables>(
          LoadCoachingDetailDocument,
          {
            mocks: { coachingAccountList: mocks },
            variables: { coachingAccountListId: accountListId },
          },
        ).coachingAccountList
      : gqlMock<
          LoadAccountListCoachingDetailQuery,
          LoadAccountListCoachingDetailQueryVariables
        >(LoadAccountListCoachingDetailDocument, {
          mocks: { accountList: mocks },
          variables: { accountListId },
        }).accountList;

  return (
    <ThemeProvider theme={theme}>
      <SidebarBalance
        hasNoAccountBalance={hasNoAccountBalance}
        balanceLoading={balanceLoading}
        accountListData={accountListData}
      />
    </ThemeProvider>
  );
};

describe('SidebarBalance', () => {
  describe.each([
    { type: AccountListTypeEnum.Coaching, name: 'coaching' },
    { type: AccountListTypeEnum.Own, name: 'own' },
  ])('$name account list', ({ type: accountListType }) => {
    it('displays the Staff Savings Fund balance under the balance', () => {
      const { getByTestId } = render(
        <TestComponent
          accountListType={accountListType}
          savingsFundBalance={2500.5}
        />,
      );

      expect(getByTestId('Balance')).toHaveTextContent('Balance: $1,000');
      expect(getByTestId('SavingsFundBalance')).toHaveTextContent(
        'Staff Savings Fund: $2,500.50',
      );
    });

    it('displays a zero balance', () => {
      const { getByTestId } = render(
        <TestComponent
          accountListType={accountListType}
          savingsFundBalance={0}
        />,
      );

      expect(getByTestId('SavingsFundBalance')).toHaveTextContent(
        'Staff Savings Fund: $0',
      );
    });

    it('hides the line when there is no Staff Savings Fund balance', () => {
      const { queryByTestId } = render(
        <TestComponent
          accountListType={accountListType}
          savingsFundBalance={null}
        />,
      );

      expect(queryByTestId('SavingsFundBalance')).not.toBeInTheDocument();
    });

    it('hides the line when there is no account balance', () => {
      const { queryByTestId } = render(
        <TestComponent
          accountListType={accountListType}
          savingsFundBalance={2500}
          hasNoAccountBalance
        />,
      );

      expect(queryByTestId('SavingsFundBalance')).not.toBeInTheDocument();
    });

    it('hides the line while the balance is loading', () => {
      const { queryByTestId } = render(
        <TestComponent
          accountListType={accountListType}
          savingsFundBalance={2500}
          balanceLoading
        />,
      );

      expect(queryByTestId('SavingsFundBalance')).not.toBeInTheDocument();
    });
  });
});
