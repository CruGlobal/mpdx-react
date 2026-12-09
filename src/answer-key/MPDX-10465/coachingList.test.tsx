import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { render } from '@testing-library/react';
import { ErgonoMockShape } from 'graphql-ergonomock';
import TestRouter from '__tests__/util/TestRouter';
import TestWrapper from '__tests__/util/TestWrapper';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { CoachingList } from 'src/components/Coaching/CoachingList';
import theme from 'src/theme';

const accountListId = 'account-list-1';

const router = {
  query: { accountListId },
  push: jest.fn(),
};

interface PersonInput {
  savingsFundBalance: number | null;
  conferenceSavingsFundBalance: number | null;
  currency?: string;
}

const renderList = ({
  savingsFundBalance,
  conferenceSavingsFundBalance,
  currency = 'USD',
}: PersonInput) => {
  const node: ErgonoMockShape = {
    id: 'coached-1',
    name: 'Avery Lee Account',
    currency,
    balance: 1000,
    savingsFundBalance,
    conferenceSavingsFundBalance,
    primaryAppeal: null,
  };

  return render(
    <ThemeProvider theme={theme}>
      <TestRouter router={router}>
        <TestWrapper>
          <GqlMockedProvider
            mocks={{
              LoadCoachingList: {
                coachingAccountLists: {
                  nodes: [node],
                  totalCount: 1,
                },
              },
            }}
          >
            <CoachingList accountListId={accountListId} />
          </GqlMockedProvider>
        </TestWrapper>
      </TestRouter>
    </ThemeProvider>,
  );
};

describe('MPDX-10465 Coaching list', () => {
  it('AC1: shows both funds, each on its own line, conference under savings', async () => {
    const { findByText, getByText } = renderList({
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

  it('AC2: an empty conference fund shows $0', async () => {
    const { findByText } = renderList({
      savingsFundBalance: 2500.5,
      conferenceSavingsFundBalance: 0,
    });

    expect(
      await findByText('Staff Conference Savings Fund: $0'),
    ).toBeInTheDocument();
  });

  it('AC3: no conference fund shows no conference line, and the savings line still shows', async () => {
    const { findByText, queryByText } = renderList({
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

  it('AC4: a conference fund with no savings fund shows only the conference line', async () => {
    const { findByText, queryByText } = renderList({
      savingsFundBalance: null,
      conferenceSavingsFundBalance: 310.25,
    });

    expect(
      await findByText('Staff Conference Savings Fund: $310.25'),
    ).toBeInTheDocument();
    expect(queryByText(/^Staff Savings Fund/)).not.toBeInTheDocument();
  });

  it('AC9: a list in CAD shows its balance in CA$ and the conference fund in US dollars', async () => {
    const { findByText, getByText } = renderList({
      savingsFundBalance: null,
      conferenceSavingsFundBalance: 310.25,
      currency: 'CAD',
    });

    expect(
      await findByText('Staff Conference Savings Fund: $310.25'),
    ).toBeInTheDocument();
    expect(getByText(/Balance: CA\$1,000/)).toBeInTheDocument();
  });
});
