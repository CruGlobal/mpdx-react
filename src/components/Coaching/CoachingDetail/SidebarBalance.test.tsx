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
  conferenceSavingsFundBalance?: number | null;
  currency?: string;
  hasNoAccountBalance?: boolean;
  balanceLoading?: boolean;
}

const accountListId = 'account-list-1';

const TestComponent: React.FC<TestComponentProps> = ({
  accountListType,
  savingsFundBalance,
  conferenceSavingsFundBalance = null,
  currency = 'USD',
  hasNoAccountBalance,
  balanceLoading,
}) => {
  const mocks = {
    balance: 1000,
    currency,
    savingsFundBalance,
    conferenceSavingsFundBalance,
  };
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

    it('displays the Staff Conference Savings Fund on its own line under the savings line', () => {
      const { getByTestId } = render(
        <TestComponent
          accountListType={accountListType}
          savingsFundBalance={2500.5}
          conferenceSavingsFundBalance={310.25}
        />,
      );

      const savings = getByTestId('SavingsFundBalance');
      const conference = getByTestId('ConferenceSavingsFundBalance');
      expect(savings).toHaveTextContent('Staff Savings Fund: $2,500.50');
      expect(conference).toHaveTextContent(
        'Staff Conference Savings Fund: $310.25',
      );
      expect(savings).not.toContainElement(conference);
      expect(
        savings.compareDocumentPosition(conference) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('displays a zero Staff Conference Savings Fund balance without a Staff Savings Fund', () => {
      const { getByTestId, queryByTestId } = render(
        <TestComponent
          accountListType={accountListType}
          savingsFundBalance={null}
          conferenceSavingsFundBalance={0}
        />,
      );

      expect(getByTestId('ConferenceSavingsFundBalance')).toHaveTextContent(
        'Staff Conference Savings Fund: $0',
      );
      expect(queryByTestId('SavingsFundBalance')).not.toBeInTheDocument();
    });

    it('hides only the conference line when there is no Staff Conference Savings Fund', () => {
      const { getByTestId, queryByTestId } = render(
        <TestComponent
          accountListType={accountListType}
          savingsFundBalance={2500.5}
          conferenceSavingsFundBalance={null}
        />,
      );

      expect(getByTestId('SavingsFundBalance')).toBeInTheDocument();
      expect(
        queryByTestId('ConferenceSavingsFundBalance'),
      ).not.toBeInTheDocument();
    });

    it('displays the Staff Conference Savings Fund in US dollars when the list is in CAD', () => {
      const { getByTestId } = render(
        <TestComponent
          accountListType={accountListType}
          savingsFundBalance={null}
          conferenceSavingsFundBalance={310.25}
          currency="CAD"
        />,
      );

      expect(getByTestId('Balance')).toHaveTextContent('Balance: CA$1,000');
      expect(getByTestId('ConferenceSavingsFundBalance')).toHaveTextContent(
        'Staff Conference Savings Fund: $310.25',
      );
    });

    it.each([
      { hasNoAccountBalance: true, reason: 'there is no account balance' },
      { balanceLoading: true, reason: 'the balance is loading' },
    ])(
      'hides the conference line when $reason',
      ({ hasNoAccountBalance, balanceLoading }) => {
        const { queryByTestId } = render(
          <TestComponent
            accountListType={accountListType}
            savingsFundBalance={2500.5}
            conferenceSavingsFundBalance={310.25}
            hasNoAccountBalance={hasNoAccountBalance}
            balanceLoading={balanceLoading}
          />,
        );

        expect(
          queryByTestId('ConferenceSavingsFundBalance'),
        ).not.toBeInTheDocument();
      },
    );
  });
});
