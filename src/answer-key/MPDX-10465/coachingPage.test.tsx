import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { ErgonoMockShape } from 'graphql-ergonomock';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider, gqlMock } from '__tests__/util/graphqlMocking';
import { render } from '__tests__/util/testingLibraryReactMock';
import {
  afterTestResizeObserver,
  beforeTestResizeObserver,
} from '__tests__/util/windowResizeObserver';
import {
  AccountListTypeEnum,
  CoachingDetail,
} from 'src/components/Coaching/CoachingDetail/CoachingDetail';
import {
  LoadAccountListCoachingDetailDocument,
  LoadAccountListCoachingDetailQuery,
  LoadAccountListCoachingDetailQueryVariables,
} from 'src/components/Coaching/CoachingDetail/LoadCoachingDetail.generated';
import { SidebarBalance } from 'src/components/Coaching/CoachingDetail/SidebarBalance';
import { levelOfEffortMocks } from 'src/components/Coaching/CoachingDetail/coachingMocks';
import { UsStaffGroupEnum } from 'src/graphql/types.generated';
import theme from 'src/theme';

jest.mock(
  'src/components/Coaching/CoachingDetail/PartnersProgress/PartnersProgress',
);

const accountListId = 'account-list-1';

const router = {
  query: { accountListId: '123' },
  isReady: true,
  push: jest.fn(),
};

interface PageInput {
  accountListType: AccountListTypeEnum;
  savingsFundBalance: number | null;
  conferenceSavingsFundBalance: number | null;
  currency?: string;
  usStaffGroup?: UsStaffGroupEnum;
}

const renderPage = ({
  accountListType,
  savingsFundBalance,
  conferenceSavingsFundBalance,
  currency = 'USD',
  usStaffGroup = UsStaffGroupEnum.SeniorStaff,
}: PageInput) => {
  const accountList: ErgonoMockShape = {
    name: 'Avery Lee Account',
    currency,
    balance: 1000,
    monthlyGoal: 55,
    savingsFundBalance,
    conferenceSavingsFundBalance,
    users: { nodes: [{ firstName: 'Avery', lastName: 'Lee' }] },
  };

  return render(
    <ThemeProvider theme={theme}>
      <TestRouter router={router}>
        <GqlMockedProvider
          mocks={{
            GetUser: { user: { usStaffGroup, spouseUsStaffGroup: null } },
            NewStaffGoalExists: {
              newStaffGoalCalculation: { id: 'goal-calculation-1' },
            },
            LoadCoachingDetail: { coachingAccountList: accountList },
            LoadAccountListCoachingDetail: { accountList },
            LoadCoachingCommitments: {
              coachingAccountList: {
                contacts: { nodes: [{ pledgeCurrency: 'USD' }] },
              },
            },
            LoadAccountListCoachingCommitments: {
              accountList: {
                contacts: { nodes: [{ pledgeCurrency: 'USD' }] },
              },
            },
            LoadCoachingNeeds: {
              coachingAccountListPledges: {
                nodes: [{ amountCurrency: 'USD' }],
              },
            },
            LoadAccountListCoachingNeeds: {
              accountListPledges: { nodes: [{ amountCurrency: 'USD' }] },
            },
            ...levelOfEffortMocks,
          }}
        >
          <CoachingDetail
            accountListId={accountListId}
            accountListType={accountListType}
          />
        </GqlMockedProvider>
      </TestRouter>
    </ThemeProvider>,
  );
};

describe('MPDX-10465 coaching page side panel', () => {
  beforeEach(() => {
    beforeTestResizeObserver();
  });

  afterEach(() => {
    afterTestResizeObserver();
  });

  describe.each([
    {
      accountListType: AccountListTypeEnum.Coaching,
      name: "AC5: a coach's view",
    },
    { accountListType: AccountListTypeEnum.Own, name: "AC6: staff's own page" },
  ])('$name', ({ accountListType }) => {
    it('shows the conference line on its own line under the savings line', async () => {
      const { findByText, getByText } = renderPage({
        accountListType,
        savingsFundBalance: 2500.5,
        conferenceSavingsFundBalance: 310.25,
      });

      const conference = await findByText(
        'Staff Conference Savings Fund: $310.25',
      );
      const savings = getByText('Staff Savings Fund: $2,500.50');

      expect(conference).not.toBe(savings);
      expect(conference).not.toContainElement(savings);
      expect(savings).not.toContainElement(conference);
      expect(
        savings.compareDocumentPosition(conference) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(getComputedStyle(conference).display).not.toBe('inline');
    });

    it('AC7: an empty fund shows $0', async () => {
      const { findByText } = renderPage({
        accountListType,
        savingsFundBalance: 2500.5,
        conferenceSavingsFundBalance: 0,
      });

      expect(
        await findByText('Staff Conference Savings Fund: $0'),
      ).toBeInTheDocument();
    });

    it('AC7: no fund shows no line', async () => {
      const { findByText, queryByText } = renderPage({
        accountListType,
        savingsFundBalance: 2500.5,
        conferenceSavingsFundBalance: null,
      });

      expect(
        await findByText('Staff Savings Fund: $2,500.50'),
      ).toBeInTheDocument();
      expect(
        queryByText(/Staff Conference Savings Fund/),
      ).not.toBeInTheDocument();
    });

    it('AC9: a list in CAD shows its balance in CA$ and the conference fund in US dollars', async () => {
      const { findByText, getByTestId } = renderPage({
        accountListType,
        savingsFundBalance: null,
        conferenceSavingsFundBalance: 310.25,
        currency: 'CAD',
      });

      expect(
        await findByText('Staff Conference Savings Fund: $310.25'),
      ).toBeInTheDocument();
      expect(getByTestId('Balance')).toHaveTextContent('CA$1,000');
    });
  });

  it("AC8: on staff's own page, hides the line when there is no staff account balance to show", async () => {
    const { findByRole, findByText, queryByText } = renderPage({
      accountListType: AccountListTypeEnum.Own,
      savingsFundBalance: 2500.5,
      conferenceSavingsFundBalance: 310.25,
      usStaffGroup: UsStaffGroupEnum.PaidWithDesignation,
    });

    expect(
      await findByText(/not connected to a staff account/),
    ).toBeInTheDocument();
    // The account list has loaded too, so the line is missing because it is
    // hidden, not because its data hasn't arrived yet.
    expect(
      await findByRole('heading', { name: 'Avery Lee Account' }),
    ).toBeInTheDocument();
    expect(
      queryByText(/Staff Conference Savings Fund/),
    ).not.toBeInTheDocument();
  });
});

describe('MPDX-10465 side panel balance while loading', () => {
  // The page passes "loading" to the balance area only on staff's own page,
  // while it waits for the user; that wait can't be held open from a page
  // test, so this goes through the balance area the page renders.
  const accountListData = (conferenceSavingsFundBalance: number | null) => {
    const accountList = {
      currency: 'USD',
      balance: 1000,
      savingsFundBalance: 2500.5,
      conferenceSavingsFundBalance,
    };
    return gqlMock<
      LoadAccountListCoachingDetailQuery,
      LoadAccountListCoachingDetailQueryVariables
    >(LoadAccountListCoachingDetailDocument, {
      mocks: { accountList },
      variables: { accountListId },
    }).accountList;
  };

  it('AC8 control: the line shows once loading is done', () => {
    const { getByText } = render(
      <ThemeProvider theme={theme}>
        <SidebarBalance accountListData={accountListData(310.25)} />
      </ThemeProvider>,
    );

    expect(
      getByText('Staff Conference Savings Fund: $310.25'),
    ).toBeInTheDocument();
  });

  it('AC8: hides the line while the balance is loading', () => {
    const { queryByText } = render(
      <ThemeProvider theme={theme}>
        <SidebarBalance
          balanceLoading
          accountListData={accountListData(310.25)}
        />
      </ThemeProvider>,
    );

    expect(
      queryByText(/Staff Conference Savings Fund/),
    ).not.toBeInTheDocument();
  });
});
