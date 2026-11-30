import { ThemeProvider } from '@mui/material/styles';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterLuxon } from '@mui/x-date-pickers/AdapterLuxon';
import { render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Settings } from 'luxon';
import { VirtuosoMockContext } from 'react-virtuoso';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import matchMediaMock from '__tests__/util/matchMediaMock';
import { ContactPanelProvider } from 'src/components/Shared/ContactPanelProvider/ContactPanelProvider';
import { UserPreferenceContext } from 'src/components/User/Preferences/UserPreferenceProvider';
import theme from 'src/theme';
import { AddressChangeHistoryQuery } from './AddressChangeHistory.generated';
import { ChangeHistoryAddresses } from './ChangeHistoryAddresses';
import {
  currentUserId,
  mockAddressChangeHistory,
} from './ChangeHistoryAddressesMock';

const accountListId = 'account-list-1';
const mutationSpy = jest.fn();

type History = AddressChangeHistoryQuery['addressChangeHistory'];

const emptyHistory: History = {
  ...mockAddressChangeHistory,
  nodes: [],
  contactIds: [],
  totalCount: 0,
  automaticCount: 0,
};

const TestComponent: React.FC<{ history?: History }> = ({
  history = mockAddressChangeHistory,
}) => (
  <ThemeProvider theme={theme}>
    <UserPreferenceContext.Provider value={{ locale: 'en-US' }}>
      <LocalizationProvider dateAdapter={AdapterLuxon} adapterLocale="en-US">
        <VirtuosoMockContext.Provider
          value={{ viewportHeight: 1000, itemHeight: 100 }}
        >
          <TestRouter router={{ query: { accountListId } }}>
            <GqlMockedProvider
              mocks={{
                GetUser: { user: { id: currentUserId } },
                AddressChangeHistory: { addressChangeHistory: history },
              }}
              onCall={mutationSpy}
            >
              <ContactPanelProvider>
                <ChangeHistoryAddresses accountListId={accountListId} />
              </ContactPanelProvider>
            </GqlMockedProvider>
          </TestRouter>
        </VirtuosoMockContext.Provider>
      </LocalizationProvider>
    </UserPreferenceContext.Provider>
  </ThemeProvider>
);

describe('ChangeHistoryAddresses search', () => {
  const nowMillis = Settings.now;
  beforeEach(() => {
    matchMediaMock({ pointer: 'fine' });
    Settings.now = () => new Date(2026, 9, 14, 15).valueOf();
  });
  afterEach(() => {
    Settings.now = nowMillis;
  });

  const searchFor = (
    { getByRole }: ReturnType<typeof render>,
    search: string,
  ) => userEvent.type(getByRole('searchbox', { name: 'Search' }), search);

  it('sends the search with the other filters once typing stops', async () => {
    const utils = render(<TestComponent />);
    await utils.findByText('4 were automatic');

    searchFor(utils, '  Smith ');

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('AddressChangeHistory', {
        accountListId,
        search: 'Smith',
        startDate: '2025-10-14',
        endDate: '2026-10-14',
      }),
    );
    expect(mutationSpy).not.toHaveGraphqlOperation('AddressChangeHistory', {
      search: 'Smi',
    });
  });

  it('keeps the search when loading the next page', async () => {
    const utils = render(
      <TestComponent
        history={{
          ...mockAddressChangeHistory,
          pageInfo: { endCursor: 'cursor-1', hasNextPage: true },
        }}
      />,
    );
    await utils.findByText('4 were automatic');
    mutationSpy.mockClear();

    searchFor(utils, 'Smith');

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('AddressChangeHistory', {
        search: 'Smith',
        after: 'cursor-1',
      }),
    );
  });

  it('shows the search empty state, then widens only the date range', async () => {
    const utils = render(<TestComponent history={emptyHistory} />);
    searchFor(utils, 'Smith');

    expect(
      await utils.findByRole('heading', {
        name: 'No address changes for "Smith" in the last 12 months',
      }),
    ).toBeInTheDocument();

    mutationSpy.mockClear();
    userEvent.click(utils.getByRole('button', { name: 'Search all dates' }));

    expect(
      await utils.findByRole('heading', {
        name: 'No address changes for "Smith"',
      }),
    ).toBeInTheDocument();
    expect(
      utils.getByRole('combobox', { name: 'Changed during' }),
    ).toHaveTextContent('Any time');
    expect(utils.getByRole('searchbox', { name: 'Search' })).toHaveValue(
      'Smith',
    );
    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('AddressChangeHistory', {
        accountListId,
        search: 'Smith',
        startDate: undefined,
        endDate: undefined,
      }),
    );
  });

  it('clears the search and every filter', async () => {
    const utils = render(<TestComponent history={emptyHistory} />);
    userEvent.click(utils.getByRole('combobox', { name: 'Partner' }));
    userEvent.click(
      within(await utils.findByRole('listbox')).getByRole('option', {
        name: 'Lost Partners',
      }),
    );
    searchFor(utils, 'Smith');
    await utils.findByRole('button', { name: 'Clear filters' });
    mutationSpy.mockClear();

    userEvent.click(utils.getByRole('button', { name: 'Clear filters' }));

    expect(utils.getByRole('searchbox', { name: 'Search' })).toHaveValue('');
    expect(utils.getByRole('combobox', { name: 'Partner' })).toHaveTextContent(
      'All Partners',
    );
    expect(
      utils.getByRole('combobox', { name: 'Changed during' }),
    ).toHaveTextContent('Last 12 Months');
    expect(
      utils.getByRole('combobox', { name: 'Change made by' }),
    ).toHaveTextContent('Anyone');
    expect(
      await utils.findByText('No address changes in the last 12 months'),
    ).toBeInTheDocument();
    // The cleared search must not linger in a request with the reset filters
    expect(mutationSpy).not.toHaveGraphqlOperation('AddressChangeHistory', {
      search: 'Smith',
    });
  });

  it('ignores a search of only spaces', async () => {
    const utils = render(<TestComponent history={emptyHistory} />);
    await utils.findByText('No address changes in the last 12 months');
    mutationSpy.mockClear();

    searchFor(utils, '   ');

    // Past the debounce, so a search that was going to be sent has been
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(mutationSpy).not.toHaveGraphqlOperation('AddressChangeHistory', {
      search: '   ',
    });
    expect(
      utils.getByText('No address changes in the last 12 months'),
    ).toBeInTheDocument();
  });

  it('does not bring back a cleared search when typing again right away', async () => {
    const utils = render(<TestComponent history={emptyHistory} />);
    searchFor(utils, 'Smith');
    await utils.findByRole('button', { name: 'Clear filters' });

    userEvent.click(utils.getByRole('button', { name: 'Clear filters' }));
    searchFor(utils, 'J');

    // The cached "Smith" results would show at once if the old search came back
    expect(
      utils.queryByRole('heading', { name: /"Smith"/ }),
    ).not.toBeInTheDocument();
    expect(
      await utils.findByRole('heading', { name: /"J"/ }),
    ).toBeInTheDocument();
  });
});
