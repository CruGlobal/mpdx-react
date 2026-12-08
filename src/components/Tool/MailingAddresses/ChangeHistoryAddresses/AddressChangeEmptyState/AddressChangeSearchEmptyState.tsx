import React from 'react';
import SearchIcon from '@mui/icons-material/Search';
import { Box, Button, Typography } from '@mui/material';
import { TFunction, useTranslation } from 'react-i18next';
import { ContactFilterChangedDuringEnum } from 'src/components/Shared/Filters/ChangedDuring/changedDuring';
import { NullStateBox } from 'src/components/Shared/Filters/NullState/NullStateBox';

const getTitle = (
  search: string,
  changedDuring: ContactFilterChangedDuringEnum | null,
  t: TFunction,
): string => {
  if (!changedDuring) {
    return t('No address changes for "{{search}}"', { search });
  }
  const titles: Record<ContactFilterChangedDuringEnum, string> = {
    [ContactFilterChangedDuringEnum.Last3Months]: t(
      'No address changes for "{{search}}" in the last 3 months',
      { search },
    ),
    [ContactFilterChangedDuringEnum.Last6Months]: t(
      'No address changes for "{{search}}" in the last 6 months',
      { search },
    ),
    [ContactFilterChangedDuringEnum.Last12Months]: t(
      'No address changes for "{{search}}" in the last 12 months',
      { search },
    ),
    [ContactFilterChangedDuringEnum.Custom]: t(
      'No address changes for "{{search}}" in the selected dates',
      { search },
    ),
  };
  return titles[changedDuring];
};

interface AddressChangeSearchEmptyStateProps {
  search: string;
  changedDuring: ContactFilterChangedDuringEnum | null;
  onSearchAllDates: () => void;
  onClearFilters: () => void;
}

export const AddressChangeSearchEmptyState: React.FC<
  AddressChangeSearchEmptyStateProps
> = ({ search, changedDuring, onSearchAllDates, onClearFilters }) => {
  const { t } = useTranslation();

  return (
    <NullStateBox data-testid="address-changes-null-state" role="status">
      <SearchIcon fontSize="large" />
      <Typography variant="h5" component="h2">
        {getTitle(search, changedDuring, t)}
      </Typography>
      <Typography my={1}>
        {changedDuring
          ? t(
              'There may be older changes, or the partner may not match your other filters.',
            )
          : t('Try a different search, or clear your filters.')}
      </Typography>
      <Box display="flex" flexWrap="wrap" justifyContent="center" gap={1.5}>
        {changedDuring && (
          <Button variant="contained" onClick={onSearchAllDates}>
            {t('Search all dates')}
          </Button>
        )}
        <Button onClick={onClearFilters}>{t('Clear filters')}</Button>
      </Box>
    </NullStateBox>
  );
};
