import React from 'react';
import SearchIcon from '@mui/icons-material/Search';
import {
  Box,
  FormControl,
  InputAdornment,
  InputLabel,
  ListSubheader,
  MenuItem,
  Select,
  TextField,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { ChangedDuringSelect } from 'src/components/Shared/Filters/ChangedDuring/ChangedDuringSelect';
import {
  ContactFilterChangedDuringEnum,
  DateRange,
} from 'src/components/Shared/Filters/ChangedDuring/changedDuring';
import { useGetUserQuery } from 'src/components/User/GetUser.generated';
import { ContactFilterPartnerEnum } from 'src/graphql/types.generated';
import { manualSourceValue, sourceToStr } from 'src/lib/sourceHelper';
import {
  MadeByOption,
  formatPartnerFilter,
  groupMadeByOptions,
} from '../helpers';
import { MadeByMenuItem } from './MadeByMenuItem';

const partnerOptions = [
  ContactFilterPartnerEnum.GaveOneOrMore,
  ContactFilterPartnerEnum.GaveLastTwoYears,
  ContactFilterPartnerEnum.Lost,
];

interface AddressFiltersProps {
  search: string;
  onSearchChange: (search: string) => void;
  partners: ContactFilterPartnerEnum;
  onPartnersChange: (partners: ContactFilterPartnerEnum) => void;
  changedDuring: ContactFilterChangedDuringEnum | null;
  onChangedDuringChange: (
    changedDuring: ContactFilterChangedDuringEnum | null,
  ) => void;
  dateRange: DateRange | null;
  onDateRangeChange: (dateRange: DateRange) => void;
  madeBy: string | null;
  madeByOptions: MadeByOption[];
  onMadeByChange: (madeBy: string | null) => void;
}

export const AddressFilters: React.FC<AddressFiltersProps> = ({
  search,
  onSearchChange,
  partners,
  onPartnersChange,
  changedDuring,
  onChangedDuringChange,
  dateRange,
  onDateRangeChange,
  madeBy,
  madeByOptions,
  onMadeByChange,
}) => {
  const { t } = useTranslation();
  const { data: userData } = useGetUserQuery();
  const currentUserId = userData?.user.id;

  const { automatic: automaticOptions, mpdx: mpdxOptions } = groupMadeByOptions(
    madeByOptions,
    currentUserId,
    t,
  );

  return (
    <Box display="flex" flexWrap="wrap" gap={2} flex="1 1 300px" minWidth={0}>
      <TextField
        size="small"
        type="search"
        label={t('Search')}
        placeholder={t('Partner name or address')}
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        sx={{ flex: '2 1 240px' }}
        slotProps={{
          inputLabel: { shrink: true },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          },
        }}
      />
      <FormControl size="small" sx={{ flex: '1 1 180px' }}>
        <InputLabel shrink id="partner-filter-label">
          {t('Partner')}
        </InputLabel>
        <Select<ContactFilterPartnerEnum>
          labelId="partner-filter-label"
          notched
          label={t('Partner')}
          value={partners}
          onChange={(event) => onPartnersChange(event.target.value)}
        >
          {partnerOptions.map((partner) => (
            <MenuItem key={partner} value={partner}>
              {formatPartnerFilter(partner, t)}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <FormControl size="small" sx={{ flex: '1 1 180px' }}>
        <InputLabel shrink id="changed-during-filter-label">
          {t('Changed during')}
        </InputLabel>
        <ChangedDuringSelect
          labelId="changed-during-filter-label"
          notched
          label={t('Changed during')}
          value={changedDuring}
          customRange={dateRange}
          onChange={onChangedDuringChange}
          onCustomRangeApply={onDateRangeChange}
        />
      </FormControl>
      <FormControl size="small" sx={{ flex: '1 1 180px' }}>
        <InputLabel shrink id="change-made-by-filter-label">
          {t('Change made by')}
        </InputLabel>
        <Select
          labelId="change-made-by-filter-label"
          displayEmpty
          notched
          label={t('Change made by')}
          value={madeBy ?? ''}
          onChange={(event) => onMadeByChange(event.target.value || null)}
        >
          <MenuItem value="">{t('Anyone')}</MenuItem>
          {automaticOptions.length > 0 && (
            <ListSubheader>{t('Automatic')}</ListSubheader>
          )}
          {automaticOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
          {mpdxOptions.length > 0 && (
            <ListSubheader>
              {t('In {{appName}}', {
                appName: sourceToStr(t, manualSourceValue),
              })}
            </ListSubheader>
          )}
          {mpdxOptions.map((option) => (
            <MadeByMenuItem
              key={option.value}
              value={option.value}
              tooltip={option.tooltip}
            >
              {option.label}
            </MadeByMenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  );
};
