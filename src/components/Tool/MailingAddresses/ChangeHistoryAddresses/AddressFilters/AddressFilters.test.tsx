import { ThemeProvider } from '@mui/material/styles';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterLuxon } from '@mui/x-date-pickers/AdapterLuxon';
import { render, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { ContactFilterPartnerEnum } from 'src/graphql/types.generated';
import theme from 'src/theme';
import {
  currentUserId,
  mockAddressChangeHistory,
} from '../ChangeHistoryAddressesMock';
import { AddressFilters } from './AddressFilters';

const onSearchChange = jest.fn();

const TestComponent: React.FC<{ search?: string }> = ({ search = '' }) => (
  <ThemeProvider theme={theme}>
    <LocalizationProvider dateAdapter={AdapterLuxon} adapterLocale="en-US">
      <GqlMockedProvider mocks={{ GetUser: { user: { id: currentUserId } } }}>
        <AddressFilters
          search={search}
          onSearchChange={onSearchChange}
          partners={ContactFilterPartnerEnum.GaveOneOrMore}
          onPartnersChange={jest.fn()}
          changedDuring={null}
          onChangedDuringChange={jest.fn()}
          dateRange={null}
          onDateRangeChange={jest.fn()}
          madeBy={null}
          madeByOptions={mockAddressChangeHistory.madeByOptions}
          onMadeByChange={jest.fn()}
        />
      </GqlMockedProvider>
    </LocalizationProvider>
  </ThemeProvider>
);

const notRecordedHelp =
  "MPDX started saving who made each change in Nov 2026. Changes made in MPDX before then don't have a name.";

describe('AddressFilters', () => {
  it('puts the search field first', () => {
    const { getByRole, container } = render(<TestComponent />);

    const search = getByRole('searchbox', { name: 'Search' });
    expect(search).toHaveAttribute('placeholder', 'Partner name or address');
    expect(container.querySelector('input, [role="combobox"]')).toBe(search);
  });

  it('reports what is typed in the search field', () => {
    const { getByRole } = render(<TestComponent />);

    userEvent.type(getByRole('searchbox', { name: 'Search' }), 'S');

    expect(onSearchChange).toHaveBeenLastCalledWith('S');
  });

  it('shows the current search', () => {
    const { getByRole } = render(<TestComponent search="Smith" />);

    expect(getByRole('searchbox', { name: 'Search' })).toHaveValue('Smith');
  });

  it('explains "Not recorded" in a tooltip on hover', async () => {
    const { getByRole, findByRole } = render(<TestComponent />);

    userEvent.click(getByRole('combobox', { name: 'Change made by' }));
    // Found by text: while the tooltip is closed, MUI copies its text into the option's title
    const option = within(await findByRole('listbox'))
      .getByText('Not recorded (before Nov 2026)')
      .closest('li');
    expect(option).toHaveAttribute('role', 'option');
    userEvent.hover(option!);

    const tooltip = await findByRole('tooltip');
    expect(tooltip).toHaveTextContent(notRecordedHelp);
    expect(option).toHaveAttribute('aria-describedby', tooltip.id);
  });

  it('explains "Not recorded" in a tooltip on keyboard focus', async () => {
    // jsdom has no :focus-visible, so MUI's Tooltip would never open on focus.
    // Treat the focused element as focus-visible, as a browser does for keyboard focus.
    const matches = Element.prototype.matches;
    const matchesSpy = jest
      .spyOn(Element.prototype, 'matches')
      .mockImplementation(function (this: Element, selector: string) {
        return selector === ':focus-visible'
          ? this === document.activeElement
          : matches.call(this, selector);
      });
    try {
      const { getByRole, findByRole } = render(<TestComponent />);

      userEvent.click(getByRole('combobox', { name: 'Change made by' }));
      await findByRole('listbox');
      userEvent.keyboard('{end}');

      expect(await findByRole('tooltip')).toHaveTextContent(notRecordedHelp);
    } finally {
      matchesSpy.mockRestore();
    }
  });

  it('keeps the other choices free of the tooltip', async () => {
    const { getByRole, findByRole, queryByRole } = render(<TestComponent />);

    userEvent.click(getByRole('combobox', { name: 'Change made by' }));
    userEvent.hover(
      within(await findByRole('listbox')).getByRole('option', {
        name: 'Jane Smith',
      }),
    );

    expect(queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
