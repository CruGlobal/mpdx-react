import Head from 'next/head';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { blockImpersonatingNonDevelopers } from 'pages/api/utils/pagePropsHelpers';
import { NsSalaryLanding } from 'src/components/HrTools/NsSalaryCalculator/Landing/NsSalaryLanding';
import { NsSalaryCalculatorAccess } from 'src/components/HrTools/NsSalaryCalculator/Shared/NsSalaryCalculatorAccess';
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

const NsSalaryCalculatorPage: React.FC = () => {
  const appName = getAppName();
  const { t } = useTranslation();
  const [isNavListOpen, setIsNavListOpen] = useState(false);

  const handleNavListToggle = () => {
    setIsNavListOpen(!isNavListOpen);
  };

  return (
    <>
      <Head>
        <title>{`${appName} | ${t('HR Tools | New Staff Salary Calculation Form')}`}</title>
      </Head>
      {/* No requireStaffAccount: the landing explains a missing staff account itself */}
      <UserTypeAccess requireUserGroups={RequiredUserGroupEnum.NsSalaryCalc}>
        <NsSalaryCalculatorAccess>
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
                />
                <NsSalaryLanding />
              </>
            }
          />
        </NsSalaryCalculatorAccess>
      </UserTypeAccess>
    </>
  );
};

export const getServerSideProps = blockImpersonatingNonDevelopers;

export default NsSalaryCalculatorPage;
