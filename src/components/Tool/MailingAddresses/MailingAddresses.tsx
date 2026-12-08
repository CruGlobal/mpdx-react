import { useRouter } from 'next/router';
import React from 'react';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HistoryIcon from '@mui/icons-material/History';
import TabContext from '@mui/lab/TabContext';
import TabList from '@mui/lab/TabList';
import TabPanel from '@mui/lab/TabPanel';
import { Tab } from '@mui/material';
import { SxProps, Theme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { useGetToolNotificationsQuery } from 'src/components/Layouts/Primary/TopBar/Items/NavMenu/GetToolNotifcations.generated';
import { getQueryParam } from 'src/lib/queryParam';
import { ChangeHistoryAddresses } from './ChangeHistoryAddresses/ChangeHistoryAddresses';
import { ConfirmAddresses } from './ConfirmAddresses/ConfirmAddresses';
import { MailingAddressesTabKey } from './MailingAddressesTabKey';
import { MailingAddressesTabLabel } from './MailingAddressesTabLabel';

const tabBorder = { border: 1, borderColor: 'divider' };

const tabSx: SxProps<Theme> = (theme) => ({
  textTransform: 'none',
  maxWidth: 'none',
  minHeight: 0,
  alignItems: 'stretch',
  textAlign: 'left',
  padding: theme.spacing(2, 2.5),
  color: 'text.primary',
  backgroundColor: 'mpdxGrayLight.main',
  ...tabBorder,
  borderBottom: 0,
  borderRadius: '6px 6px 0 0',
  opacity: 1,
  '&:hover': {
    backgroundColor: 'common.white',
    borderColor: 'mpdxBlue.main',
  },
  '&.Mui-selected': {
    color: 'text.primary',
    backgroundColor: 'common.white',
    borderColor: 'divider',
    borderTop: `4px solid ${theme.palette.mpdxBlue.main}`,
    paddingTop: 1.75,
    // Covers the panel's top border so the tab and panel read as one card
    marginBottom: '-1px',
    paddingBottom: '17px',
    zIndex: 1,
  },
});

interface Props {
  accountListId: string;
}

export const MailingAddresses: React.FC<Props> = ({ accountListId }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const selectedTab =
    getQueryParam(router.query, 'mailingTab') === MailingAddressesTabKey.History
      ? MailingAddressesTabKey.History
      : MailingAddressesTabKey.Confirm;

  const { data: toolNotificationsData } = useGetToolNotificationsQuery({
    variables: { accountListId },
  });
  const toConfirmCount =
    toolNotificationsData?.fixMailingAddresses.totalCount ?? 0;

  const handleTabChange = (
    _event: React.SyntheticEvent,
    tab: MailingAddressesTabKey,
  ) => {
    router.push(
      {
        pathname: router.pathname,
        query: { ...router.query, mailingTab: tab },
      },
      undefined,
      { shallow: true },
    );
  };

  return (
    <TabContext value={selectedTab}>
      <TabList
        onChange={handleTabChange}
        variant="fullWidth"
        slotProps={{ indicator: { sx: { display: 'none' } } }}
        sx={{
          // MUI clips the tabs, which would hide the selected tab's overlap.
          // The scroller's overflow is an inline style, so it needs !important.
          overflow: 'visible',
          '& .MuiTabs-scroller': { overflow: 'visible !important' },
          '& .MuiTabs-flexContainer': { gap: 1, alignItems: 'flex-end' },
        }}
      >
        <Tab
          label={
            <MailingAddressesTabLabel
              icon={<CheckCircleIcon sx={{ color: 'mpdxGrayDark.main' }} />}
              iconBackground="mpdxYellow.main"
              title={t('Confirm addresses')}
              description={t("Pick each partner's primary address.")}
              count={toConfirmCount}
              selected={selectedTab === MailingAddressesTabKey.Confirm}
            />
          }
          value={MailingAddressesTabKey.Confirm}
          sx={tabSx}
        />
        <Tab
          label={
            <MailingAddressesTabLabel
              icon={<HistoryIcon sx={{ color: 'mpdxBlue.main' }} />}
              iconBackground="mpdxBlue.light"
              title={t('Change history')}
              description={t('See what changed, when, and by whom.')}
              selected={selectedTab === MailingAddressesTabKey.History}
            />
          }
          value={MailingAddressesTabKey.History}
          sx={tabSx}
        />
      </TabList>
      <TabPanel
        value={MailingAddressesTabKey.Confirm}
        sx={{ ...tabBorder, borderRadius: '0 0 4px 4px' }}
      >
        <ConfirmAddresses accountListId={accountListId} />
      </TabPanel>
      <TabPanel
        value={MailingAddressesTabKey.History}
        sx={{ ...tabBorder, borderRadius: '0 0 4px 4px' }}
      >
        <ChangeHistoryAddresses accountListId={accountListId} />
      </TabPanel>
    </TabContext>
  );
};
