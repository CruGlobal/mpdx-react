import React from 'react';
import { Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { AutosaveForm } from 'src/components/Shared/Autosave/AutosaveForm';
import { LoadErrorAlert } from 'src/components/Shared/LoadErrorAlert/LoadErrorAlert';
import { useAccountListId } from 'src/hooks/useAccountListId';
import { PanelLayout } from '../Shared/CalculationReports/PanelLayout/PanelLayout';
import { useIconPanelItems } from '../Shared/CalculationReports/PanelLayout/useIconPanelItems';
import { PanelTypeEnum } from '../Shared/CalculationReports/Shared/sharedTypes';
import { StepsList } from '../Shared/CalculationReports/StepsList/StepsList';
import { HcmUnavailableAlert } from '../Shared/HcmData/HcmUnavailableAlert';
import { NsCurrentStep } from './NsCurrentStep';
import { useNsSalaryCalculator } from './NsSalaryCalculatorContext';
import { NsStepNavigation } from './NsStepNavigation';
import { NsSummaryStep } from './Summary/NsSummaryStep';

/**
 * Whether to show the steps. Sending the request makes it Pending, which ends editing, but the
 * Receipt step still has to show afterward.
 */
const useShowSteps = (): boolean => {
  const { editing, currentIndex, steps } = useNsSalaryCalculator();
  return editing || currentIndex === steps.length - 1;
};

const MainContent: React.FC = () => {
  const { t } = useTranslation();
  const { hcmUnavailable, refetchHcm, loadError, refetchRequest } =
    useNsSalaryCalculator();
  const showSteps = useShowSteps();

  return (
    <Stack gap={4} maxWidth={800}>
      {hcmUnavailable ? (
        <HcmUnavailableAlert refetch={refetchHcm} />
      ) : loadError ? (
        <LoadErrorAlert
          message={t(
            'Your New Staff Salary Request could not be loaded. Please try again later.',
          )}
          onRetry={refetchRequest}
        />
      ) : (
        <AutosaveForm>
          {showSteps ? <NsCurrentStep /> : <NsSummaryStep key="summary" />}
          <NsStepNavigation />
        </AutosaveForm>
      )}
    </Stack>
  );
};

export const NsSalaryCalculator: React.FC = () => {
  const { t } = useTranslation();
  const accountListId = useAccountListId();
  const { steps, currentIndex, percentComplete, isDrawerOpen, toggleDrawer } =
    useNsSalaryCalculator();
  const showSteps = useShowSteps();

  const iconPanelItems = useIconPanelItems(isDrawerOpen, toggleDrawer);

  return (
    <PanelLayout
      panelType={PanelTypeEnum.Other}
      percentComplete={showSteps ? percentComplete : null}
      steps={steps}
      currentIndex={currentIndex}
      icons={showSteps ? iconPanelItems : []}
      sidebarContent={<StepsList steps={steps} />}
      sidebarTitle={t('Form Steps')}
      isSidebarOpen={showSteps && isDrawerOpen}
      sidebarAriaLabel={t('New Staff Salary Calculator Sections')}
      mainContent={<MainContent />}
      backHref={`/accountLists/${accountListId}/hrTools/nsSalaryCalculator`}
    />
  );
};
