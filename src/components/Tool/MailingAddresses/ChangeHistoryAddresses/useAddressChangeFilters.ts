import { useState } from 'react';
import {
  ContactFilterChangedDuringEnum,
  DateRange,
  getChangedDuringRange,
} from 'src/components/Shared/Filters/ChangedDuring/changedDuring';
import { ContactFilterPartnerEnum } from 'src/graphql/types.generated';
import { useDebouncedCallback } from 'src/hooks/useDebounce';
import { AddressChangeFilter } from './AddressChangeEmptyState/AddressChangeEmptyState';

const getEmptyStateFilter = (
  otherFilters: boolean,
  changedDuring: ContactFilterChangedDuringEnum | null,
): AddressChangeFilter => {
  if (otherFilters) {
    return 'other';
  }
  if (!changedDuring) {
    return 'none';
  }
  return changedDuring === ContactFilterChangedDuringEnum.Last12Months
    ? 'defaultRange'
    : 'other';
};

const searchDebounceMs = 500;
const defaultPartners = ContactFilterPartnerEnum.GaveOneOrMore;
const defaultChangedDuring = ContactFilterChangedDuringEnum.Last12Months;

export const useAddressChangeFilters = () => {
  const [search, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const applySearch = useDebouncedCallback(
    (value: string) => setDebouncedSearch(value.trim()),
    searchDebounceMs,
  );
  const setSearch = (value: string) => {
    setSearchText(value);
    applySearch(value);
    // Clearing applies at once, so a cleared search never goes out with reset filters
    if (!value.trim()) {
      setDebouncedSearch('');
    }
  };
  const [partners, setPartners] = useState(defaultPartners);
  const [changedDuring, setChangedDuring] =
    useState<ContactFilterChangedDuringEnum | null>(defaultChangedDuring);
  const [customRange, setCustomRange] = useState<DateRange | null>(null);
  const [madeBy, setMadeBy] = useState<string | null>(null);
  const dateRange = getChangedDuringRange(changedDuring, customRange);
  const emptyStateFilter = getEmptyStateFilter(
    partners !== defaultPartners || !!madeBy,
    changedDuring,
  );

  const handleCustomRangeChange = (range: DateRange) => {
    setCustomRange(range);
    setChangedDuring(ContactFilterChangedDuringEnum.Custom);
  };

  const searchAllDates = () => setChangedDuring(null);

  const clearFilters = () => {
    setSearch('');
    setPartners(defaultPartners);
    setChangedDuring(defaultChangedDuring);
    setCustomRange(null);
    setMadeBy(null);
  };

  return {
    search,
    setSearch,
    debouncedSearch,
    searchAllDates,
    clearFilters,
    partners,
    setPartners,
    changedDuring,
    setChangedDuring,
    customRange,
    handleCustomRangeChange,
    madeBy,
    setMadeBy,
    dateRange,
    emptyStateFilter,
  };
};
