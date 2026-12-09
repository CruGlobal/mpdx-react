import Head from 'next/head';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { blockImpersonatingNonDevelopers } from 'pages/api/utils/pagePropsHelpers';
import { NsSalaryCalculator } from 'src/components/HrTools/NsSalaryCalculator/NsSalaryCalculator';
import {
  NsSalaryCalculatorProvider,
  useNsSalaryCalculator,
} from 'src/components/HrTools/NsSalaryCalculator/NsSalaryCalculatorContext';
import { NsSalaryCalculatorAccess } from 'src/components/HrTools/NsSalaryCalculator/Shared/NsSalaryCalculatorAccess';
import { SavingStatus } from 'src/components/HrTools/Shared/CalculationReports/SavingStatus/SavingStatus';
import {
  HcmSyncHeaderStatus,
  HcmSyncStatusProvider,
} from 'src/components/HrTools/Shared/HcmSyncStatus/HcmSyncStatus';
import { SidePanelsLayout } from 'src/components/Layouts/SidePanelsLayout';
import {
  HeaderTypeEnum,
  MultiPageHeader,
} from 'src/components/Shared/MultiPageLayout/MultiPageHeader';
import {
  MultiPageMenu,
  NavTypeEnum,
} from 'src/components/Shared/MultiPageLayout/MultiPageMenu/MultiPageMenu';
import {
  RequiredUserGroupEnum,
  UserTypeAccess,
} from 'src/components/Shared/UserTypeAccess/UserTypeAccess';
import { getAppName } from 'src/lib/getAppName';

const NsSalaryCalculatorSavingStatus: React.FC = () => {
  const { request, isMutating, loading } = useNsSalaryCalculator();
  return (
    <SavingStatus
      loading={loading}
      hasData={!!request}
      isMutating={isMutating}
      lastSavedAt={request?.updatedAt ?? null}
    />
  );
};

const NsSalaryCalculatorInnerPage: React.FC = () => {
  const appName = getAppName();
  const { t } = useTranslation();
  const [isNavListOpen, setIsNavListOpen] = useState(false);
  const { request } = useNsSalaryCalculator();
  // The form reads names from HCM once the request loads, so the status waits for it too
  const hcmSync = { skip: !request };

  const handleNavListToggle = () => {
    setIsNavListOpen(!isNavListOpen);
  };

  return (
    <>
      <Head>
        <title>{`${appName} | ${t('HR Tools | New Staff Salary Calculation Form')}`}</title>
      </Head>
      {/* No requireStaffAccount: the landing explains what to do without a staff account */}
      <UserTypeAccess requireUserGroups={RequiredUserGroupEnum.NsSalaryCalc}>
        <SidePanelsLayout
          isScrollBox={false}
          leftPanel={
            <MultiPageMenu
              isOpen={isNavListOpen}
              selectedId="nsSalaryCalculator"
              onClose={handleNavListToggle}
              navType={NavTypeEnum.HrTools}
            />
          }
          leftOpen={isNavListOpen}
          leftWidth="290px"
          mainContent={
            <>
              <MultiPageHeader
                isNavListOpen={isNavListOpen}
                onNavListToggle={handleNavListToggle}
                title={t('New Staff Salary Calculation Form')}
                headerType={HeaderTypeEnum.HrTools}
                titleExtra={<HcmSyncHeaderStatus {...hcmSync} />}
                rightExtra={<NsSalaryCalculatorSavingStatus />}
              />
              <HcmSyncStatusProvider {...hcmSync}>
                <NsSalaryCalculator />
              </HcmSyncStatusProvider>
            </>
          }
        />
      </UserTypeAccess>
    </>
  );
};

// Outside the provider, so the request is not loaded while the form is hidden
export const NsSalaryCalculatorRequestPage: React.FC = () => (
  <NsSalaryCalculatorAccess>
    <NsSalaryCalculatorProvider>
      <NsSalaryCalculatorInnerPage />
    </NsSalaryCalculatorProvider>
  </NsSalaryCalculatorAccess>
);

export const getServerSideProps = blockImpersonatingNonDevelopers;

export default NsSalaryCalculatorRequestPage;
