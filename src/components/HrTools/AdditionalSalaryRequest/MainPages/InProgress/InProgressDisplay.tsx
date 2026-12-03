import NextLink from 'next/link';
import { SwapHorizSharp } from '@mui/icons-material';
import { Box, Button, Link, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { PanelLayout } from 'src/components/HrTools/Shared/CalculationReports/PanelLayout/PanelLayout';
import { useIconPanelItems } from 'src/components/HrTools/Shared/CalculationReports/PanelLayout/useIconPanelItems';
import {
  PageEnum,
  PanelTypeEnum,
} from 'src/components/HrTools/Shared/CalculationReports/Shared/sharedTypes';
import { useAdditionalSalaryRequest } from '../../Shared/AdditionalSalaryRequestContext';
import { useSpouseLink } from '../../Shared/useSpouseLink';

const InProgressMainContent: React.FC = () => {
  const { t } = useTranslation();

  const { handleDeleteRequest, requestId, spouse, setPageType, goToStep } =
    useAdditionalSalaryRequest();
  const { spouseLinkText, spouseLinkHref } = useSpouseLink();

  return (
    <>
      <Typography variant="h5">
        {t('Your Additional Salary Request')}
      </Typography>
      <Typography variant="body1" sx={{ mt: 3 }}>
        {t(
          'You have a saved Additional Salary Request in progress that has not been submitted.',
        )}
      </Typography>
      <Box sx={{ mt: 4, display: 'flex', gap: 1 }}>
        <Button
          variant="contained"
          onClick={() => {
            setPageType(PageEnum.Edit);
            goToStep(1);
          }}
        >
          {t('Continue Request')}
        </Button>
        <Button
          component="button"
          variant="outlined"
          onClick={() => {
            // The global Apollo error link already shows and reports mutation errors.
            // Catch them here so RUM doesn't also log an unhandled rejection.
            handleDeleteRequest(requestId ?? '', false).catch(() => {});
          }}
        >
          {t('Discard & Start Over')}
        </Button>
      </Box>
      {spouse && (
        <Box sx={{ mt: 4 }}>
          <SwapHorizSharp
            sx={{
              verticalAlign: 'middle',
              mr: 1,
              color: 'rgba(0, 0, 0, 0.54)',
            }}
          />
          <Link component={NextLink} href={spouseLinkHref} shallow>
            {spouseLinkText}
          </Link>
        </Box>
      )}
    </>
  );
};

export const InProgressDisplay: React.FC = () => {
  const { t } = useTranslation();
  const { isDrawerOpen, toggleDrawer } = useAdditionalSalaryRequest();
  const iconPanelItems = useIconPanelItems(isDrawerOpen, toggleDrawer);

  return (
    <PanelLayout
      panelType={PanelTypeEnum.Other}
      percentComplete={null}
      backHref={''}
      sidebarTitle={t('Additional Salary Request')}
      icons={iconPanelItems}
      isSidebarOpen={isDrawerOpen}
      mainContent={<InProgressMainContent />}
    />
  );
};
