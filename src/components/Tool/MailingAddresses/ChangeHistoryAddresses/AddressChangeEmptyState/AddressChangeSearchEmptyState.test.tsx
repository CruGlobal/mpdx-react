import { ThemeProvider } from '@mui/material/styles';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContactFilterChangedDuringEnum } from 'src/components/Shared/Filters/ChangedDuring/changedDuring';
import theme from 'src/theme';
import { AddressChangeSearchEmptyState } from './AddressChangeSearchEmptyState';

const onSearchAllDates = jest.fn();
const onClearFilters = jest.fn();

const renderEmptyState = (
  changedDuring: ContactFilterChangedDuringEnum | null,
) =>
  render(
    <ThemeProvider theme={theme}>
      <AddressChangeSearchEmptyState
        search="Smith"
        changedDuring={changedDuring}
        onSearchAllDates={onSearchAllDates}
        onClearFilters={onClearFilters}
      />
    </ThemeProvider>,
  );

describe('AddressChangeSearchEmptyState', () => {
  it.each([
    [ContactFilterChangedDuringEnum.Last3Months, 'in the last 3 months'],
    [ContactFilterChangedDuringEnum.Last6Months, 'in the last 6 months'],
    [ContactFilterChangedDuringEnum.Last12Months, 'in the last 12 months'],
    [ContactFilterChangedDuringEnum.Custom, 'in the selected dates'],
  ])('names the search and the %s range', (changedDuring, range) => {
    const { getByRole, getByText } = renderEmptyState(changedDuring);

    expect(
      getByRole('heading', { name: `No address changes for "Smith" ${range}` }),
    ).toBeInTheDocument();
    expect(
      getByText(
        'There may be older changes, or the partner may not match your other filters.',
      ),
    ).toBeInTheDocument();
  });

  it('is announced to screen readers', () => {
    const { getByTestId } = renderEmptyState(
      ContactFilterChangedDuringEnum.Last12Months,
    );

    expect(getByTestId('address-changes-null-state')).toHaveAttribute(
      'role',
      'status',
    );
  });

  it('searches all dates or clears the filters', () => {
    const { getByRole } = renderEmptyState(
      ContactFilterChangedDuringEnum.Last12Months,
    );

    userEvent.click(getByRole('button', { name: 'Search all dates' }));
    expect(onSearchAllDates).toHaveBeenCalled();

    userEvent.click(getByRole('button', { name: 'Clear filters' }));
    expect(onClearFilters).toHaveBeenCalled();
  });

  it('hides Search all dates when the range is already any time', () => {
    const { getByRole, queryByRole, getByText } = renderEmptyState(null);

    expect(
      getByRole('heading', { name: 'No address changes for "Smith"' }),
    ).toBeInTheDocument();
    expect(
      getByText('Try a different search, or clear your filters.'),
    ).toBeInTheDocument();
    expect(
      queryByRole('button', { name: 'Search all dates' }),
    ).not.toBeInTheDocument();
    expect(getByRole('button', { name: 'Clear filters' })).toBeInTheDocument();
  });
});
