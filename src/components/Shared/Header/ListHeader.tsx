import React, { ReactElement } from 'react';
import ViewList from '@mui/icons-material/ViewList';
import { Box, Checkbox } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { useContactPanel } from 'src/components/Shared/ContactPanelProvider/ContactPanelProvider';
import { useUrlFilters } from 'src/components/Shared/UrlFiltersProvider/UrlFiltersProvider';
import theme from 'src/theme';
import { ContactsMassActionsDropdown } from '../MassActions/ContactsMassActionsDropdown';
import { TasksMassActionsDropdown } from '../MassActions/TasksMassActionsDropdown';
import { SearchBox } from '../SearchBox/SearchBox';
import { NavFilterIcon } from '../styledComponents/NavFilterIcon';
import { StarFilterButton } from './StarFilterButton/StarFilterButton';
import { FilterButton } from './styledComponents';

export const headerHeight = theme.spacing(12);

const HeaderWrap = styled(Box, {
  shouldForwardProp: (prop) =>
    prop !== 'contactPanelOpen' && prop !== 'searchOnOwnRow',
})<{ contactPanelOpen?: boolean; searchOnOwnRow?: boolean }>(
  ({ searchOnOwnRow }) => ({
    paddingLeft: theme.spacing(0.5),
    paddingRight: theme.spacing(0.5),
    height: headerHeight,
    display: 'flex',
    justifyContent: 'space-between',
    borderBottom: `1px solid ${theme.palette.grey[200]}`,
    [theme.breakpoints.down('sm')]: {
      paddingRight: theme.spacing(2),
      ...(searchOnOwnRow && {
        flexWrap: 'wrap',
        alignItems: 'center',
        alignContent: 'center',
        rowGap: theme.spacing(0.5),
      }),
    },
  }),
);

const phoneSearchRowSx = {
  [theme.breakpoints.down('sm')]: {
    order: 1,
    flexBasis: '100%',
    marginLeft: theme.spacing(1.5),
    // Short enough to fit under the 48px Actions button in the fixed-height header
    '& .MuiInputBase-root': { height: 40 },
  },
};

const HeaderWrapInner = styled(Box)(({}) => ({
  display: 'flex',
  alignItems: 'center',
}));

const StyledCheckbox = styled(Checkbox)(({ theme }) => ({
  padding: theme.spacing(1.5),
  marginRight: theme.spacing(0.5),
  '&:hover': {
    backgroundColor: 'rgba(0, 0, 0, 0.04)',
  },
}));

const ItemsShowingText = styled('p')(({ theme }) => ({
  marginLeft: theme.spacing(2),
  color: theme.palette.text.secondary,
  fontFamily: theme.typography.fontFamily,
}));

export enum TableViewModeEnum {
  List = 'list',
  Flows = 'flows',
  Map = 'map',
}

export enum ListHeaderCheckBoxState {
  Unchecked = 'unchecked',
  Checked = 'checked',
  Partial = 'partial',
}

export enum PageEnum {
  Contact = 'contact',
  Task = 'task',
  Report = 'report',
  Appeal = 'appeal',
}

interface ListHeaderProps {
  page: PageEnum;
  headerCheckboxState: ListHeaderCheckBoxState;
  filterPanelOpen: boolean;
  contactsView?: TableViewModeEnum;
  toggleFilterPanel: () => void;
  onCheckAllItems: (event: React.ChangeEvent<HTMLInputElement>) => void;
  totalItems?: number;
  leftButtonGroup?: ReactElement;
  buttonGroup?: ReactElement;
  selectedIds: string[];
  massDeselectAll?: () => void;
  showShowingCount?: boolean;
  isExcludedAppealPage?: boolean;
  // Forwarded to the search box so it can show a spinner while the search it drives is in
  // flight (safety-net monitor 312883915).
  searchLoading?: boolean;
}

export const ListHeader: React.FC<ListHeaderProps> = ({
  page,
  headerCheckboxState,
  filterPanelOpen,
  toggleFilterPanel,
  onCheckAllItems,
  totalItems,
  leftButtonGroup,
  buttonGroup,
  contactsView,
  selectedIds,
  massDeselectAll,
  showShowingCount = false,
  isExcludedAppealPage = false,
  searchLoading,
}) => {
  const { isOpen: contactPanelOpen } = useContactPanel();
  const { searchTerm, setSearchTerm, starred, setStarred } = useUrlFilters();

  const { t } = useTranslation();

  // On phones the task buttons leave the search box only a sliver of the row,
  // so it wraps onto its own row below them
  const searchOnOwnRow = page === PageEnum.Task;

  return (
    <HeaderWrap
      contactPanelOpen={contactPanelOpen}
      searchOnOwnRow={searchOnOwnRow}
    >
      <HeaderWrapInner
        style={{ marginRight: 8 }}
        sx={
          searchOnOwnRow
            ? { display: { xs: 'contents', sm: 'flex' } }
            : undefined
        }
      >
        {contactsView !== TableViewModeEnum.Map && (
          <StyledCheckbox
            name="check all"
            checked={headerCheckboxState === ListHeaderCheckBoxState.Checked}
            color="secondary"
            indeterminate={
              headerCheckboxState === ListHeaderCheckBoxState.Partial
            }
            onChange={onCheckAllItems}
            disabled={!totalItems}
          />
        )}
        {page === PageEnum.Appeal && leftButtonGroup && (
          <Box>{leftButtonGroup}</Box>
        )}
        <FilterButton onClick={toggleFilterPanel} panelOpen={filterPanelOpen}>
          {contactsView === TableViewModeEnum.Map ? (
            <ViewList titleAccess={t('Toggle Contact List')} />
          ) : (
            <NavFilterIcon titleAccess={t('Toggle Filter Panel')} />
          )}
        </FilterButton>
        <SearchBox
          showContactSearchIcon={page === PageEnum.Task ? false : true}
          searchTerm={searchTerm}
          onChange={setSearchTerm}
          placeholder={
            page === PageEnum.Task ? t('Search Tasks') : t('Search Contacts')
          }
          page={page}
          sx={searchOnOwnRow ? phoneSearchRowSx : undefined}
          loading={searchLoading}
        />
        <ItemsShowingText
          data-testid="showing-text"
          sx={{ display: { xs: 'none', sm: 'block' } }}
        >
          {showShowingCount
            ? t('Showing {{count}}', { count: totalItems })
            : ''}
        </ItemsShowingText>
      </HeaderWrapInner>
      <HeaderWrapInner
        sx={{ marginLeft: searchOnOwnRow ? { xs: 'auto', sm: 1 } : 1 }}
      >
        {!!selectedIds.length && (
          <ItemsShowingText
            sx={{ marginRight: 2, display: { xs: 'none', sm: 'block' } }}
          >
            {t('{{count}} Selected', { count: selectedIds.length })}
          </ItemsShowingText>
        )}
        {(page === PageEnum.Contact || page === PageEnum.Appeal) && (
          <ContactsMassActionsDropdown
            filterPanelOpen={filterPanelOpen}
            buttonGroup={buttonGroup}
            contactsView={contactsView}
            selectedIds={selectedIds}
            page={page}
            isExcludedAppealPage={isExcludedAppealPage}
          />
        )}
        {page === PageEnum.Report && (
          <Box mr={2}>
            <ContactsMassActionsDropdown
              filterPanelOpen={filterPanelOpen}
              buttonGroup={buttonGroup}
              contactsView={contactsView}
              selectedIds={selectedIds}
              page={page}
            />
          </Box>
        )}
        {page === PageEnum.Task && (
          <TasksMassActionsDropdown
            buttonGroup={buttonGroup}
            selectedIds={selectedIds}
            massDeselectAll={massDeselectAll}
            selectedIdCount={
              headerCheckboxState === ListHeaderCheckBoxState.Checked
                ? (totalItems ?? 0)
                : selectedIds.length
            }
          />
        )}

        {page !== PageEnum.Report && (
          // This hidden doesn't remove from document
          <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
            <StarFilterButton
              starredFilter={starred}
              toggleStarredFilter={setStarred}
            />
          </Box>
        )}
      </HeaderWrapInner>
    </HeaderWrap>
  );
};
