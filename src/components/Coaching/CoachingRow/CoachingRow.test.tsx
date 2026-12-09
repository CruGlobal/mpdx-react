import React from 'react';
import { ThemeProvider } from '@emotion/react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider, gqlMock } from '__tests__/util/graphqlMocking';
import theme from 'src/theme';
import {
  CoachedPersonFragment,
  CoachedPersonFragmentDoc,
} from '../LoadCoachingList.generated';
import { CoachingRow } from './CoachingRow';

const accountListId = 'account-list-1';

const router = {
  query: { accountListId },
  isReady: true,
};

const mutationSpy = jest.fn();

interface TestComponentProps {
  savingsFundBalance?: number | null;
  conferenceSavingsFundBalance?: number | null;
  currency?: string;
}

const TestComponent: React.FC<TestComponentProps> = ({
  savingsFundBalance = null,
  conferenceSavingsFundBalance = null,
  currency = 'USD',
}) => {
  const coachingAccount = gqlMock<CoachedPersonFragment>(
    CoachedPersonFragmentDoc,
    {
      mocks: {
        id: 'coaching-account',
        name: 'John Doe Account',
        currency,
        primaryAppeal: null,
        balance: 100,
        savingsFundBalance,
        conferenceSavingsFundBalance,
        users: {
          nodes: [
            { firstName: 'John', lastName: 'Doe' },
            { firstName: 'Sally', lastName: 'Doe' },
          ],
        },
      },
    },
  );

  return (
    <TestRouter router={router}>
      <ThemeProvider theme={theme}>
        <GqlMockedProvider onCall={mutationSpy}>
          <CoachingRow
            accountListId={accountListId}
            coachingAccount={coachingAccount}
          />
        </GqlMockedProvider>
      </ThemeProvider>
    </TestRouter>
  );
};

describe('CoachingRow', () => {
  it('renders', async () => {
    const { getByRole, getByText } = render(<TestComponent />);

    expect(
      getByRole('heading', { name: 'John Doe Account' }),
    ).toBeInTheDocument();
    expect(getByText('John Doe, Sally Doe')).toBeInTheDocument();
    expect(getByText('Balance: $100')).toBeInTheDocument();
  });

  it('shows the Staff Savings Fund balance under the balance', () => {
    const { getByText } = render(<TestComponent savingsFundBalance={2500.5} />);

    expect(getByText('Staff Savings Fund: $2,500.50')).toBeInTheDocument();
  });

  it('shows a zero Staff Savings Fund balance', () => {
    const { getByText } = render(<TestComponent savingsFundBalance={0} />);

    expect(getByText('Staff Savings Fund: $0')).toBeInTheDocument();
  });

  it('hides the Staff Savings Fund line when there is no balance', () => {
    const { queryByText } = render(<TestComponent savingsFundBalance={null} />);

    expect(queryByText(/Staff Savings Fund/)).not.toBeInTheDocument();
  });

  it('shows the Staff Conference Savings Fund on its own line under the savings line', () => {
    const { getByText } = render(
      <TestComponent
        savingsFundBalance={2500.5}
        conferenceSavingsFundBalance={310.25}
      />,
    );

    const savings = getByText('Staff Savings Fund: $2,500.50');
    const conference = getByText('Staff Conference Savings Fund: $310.25');
    expect(savings).not.toContainElement(conference);
    expect(
      savings.compareDocumentPosition(conference) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('shows a zero Staff Conference Savings Fund balance', () => {
    const { getByText } = render(
      <TestComponent conferenceSavingsFundBalance={0} />,
    );

    expect(getByText('Staff Conference Savings Fund: $0')).toBeInTheDocument();
  });

  it('hides the Staff Conference Savings Fund line when there is none, and keeps the savings line', () => {
    const { getByText, queryByText } = render(
      <TestComponent
        savingsFundBalance={2500.5}
        conferenceSavingsFundBalance={null}
      />,
    );

    expect(getByText('Staff Savings Fund: $2,500.50')).toBeInTheDocument();
    expect(
      queryByText(/Staff Conference Savings Fund/),
    ).not.toBeInTheDocument();
  });

  it('shows the Staff Conference Savings Fund line without a Staff Savings Fund', () => {
    const { getByText, queryByText } = render(
      <TestComponent
        savingsFundBalance={null}
        conferenceSavingsFundBalance={310.25}
      />,
    );

    expect(
      getByText('Staff Conference Savings Fund: $310.25'),
    ).toBeInTheDocument();
    expect(queryByText(/^Staff Savings Fund/)).not.toBeInTheDocument();
  });

  it('shows the Staff Conference Savings Fund in US dollars when the list is in CAD', () => {
    const { getByText } = render(
      <TestComponent conferenceSavingsFundBalance={310.25} currency="CAD" />,
    );

    expect(getByText('Balance: CA$100')).toBeInTheDocument();
    expect(
      getByText('Staff Conference Savings Fund: $310.25'),
    ).toBeInTheDocument();
  });

  it('deletes coaching account list', async () => {
    const { getByRole } = render(<TestComponent />);

    userEvent.click(getByRole('button'));
    userEvent.click(getByRole('button', { name: 'Yes' }));

    await waitFor(() => {
      expect(mutationSpy).toHaveGraphqlOperation('DeleteCoachingAccountList', {
        accountListId: 'coaching-account',
        coachId: 'user-1',
      });
    });
  });
});
