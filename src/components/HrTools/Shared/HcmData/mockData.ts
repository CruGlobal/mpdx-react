import { MinistersHousingIneligibilityReasonEnum } from 'src/graphql/types.generated';
import { HcmQuery } from './Hcm.generated';

const johnDoe: HcmQuery['hcm'][number]['staffInfo'] = {
  id: `ID000000`,
  personNumber: `000123456`,
  lastName: `Doe`,
  firstName: `John`,
  preferredName: `John`,
  age: 35,
  addressLine1: '100 Lake Hart Dr',
  addressLine2: '',
  city: 'Orlando',
  country: 'US',
  state: 'FL',
  zipCode: '32832',
  dependentChildrenWithHealthcareBenefits: null,
  secaStatus: null,
  emailAddress: 'john.doe@cru.org',
  primaryPhoneNumber: '1234567890',
};

const janeDoe: HcmQuery['hcm'][number]['staffInfo'] = {
  ...johnDoe,
  id: `ID111111`,
  personNumber: `000789123`,
  firstName: `Jane`,
  preferredName: `Jane`,
  age: 35,
  emailAddress: 'jane.doe@cru.org',
  primaryPhoneNumber: '9876543210',
};

const noMhaAndNoException: HcmQuery['hcm'][number] = {
  syncedAt: null,
  outOfSync: false,
  salaryRequestEligible: true,
  designationSupportCalculatorEligible: false,
  newStaffSalaryRequestEligible: false,
  staffInfo: johnDoe,
  mhaRequest: {
    currentApprovedOverallAmount: null,
    boardApprovedOverallAmount: null,
    currentTakenAmount: null,
    boardApprovedOnDate: null,
  },
  mhaEit: {
    mhaEligibility: true,
    ineligibilityReasonCode: null,
  },
  mhaBoardApproval: {
    mhaEligibility: false,
    ineligibilityReasonCode:
      MinistersHousingIneligibilityReasonEnum.MissingBoardApprovedOnDate,
  },
  mhaNewRequest: {
    mhaEligibility: true,
    ineligibilityReasonCode: null,
  },
  mhiEit: {
    mhiEligibility: false,
    ineligibilityReasonCode:
      MinistersHousingIneligibilityReasonEnum.NonItalyMha,
  },
  asrEit: {
    asrEligibility: true,
  },
  exceptionSalaryCap: {
    amount: null,
    effectiveDate: null,
  },
  fourOThreeB: {
    currentTaxDeferredContributionPercentage: 6,
    currentRothContributionPercentage: 4,
    maximumContributionLimit: 19500,
  },
  currentSalary: {
    lastUpdated: '2023-04-01',
    grossSalaryAmount: 60000,
    lastRegularPaymentDate: null,
  },
};

const ineligibleAndNoException: HcmQuery['hcm'][number] = {
  ...noMhaAndNoException,
  mhaEit: {
    mhaEligibility: false,
    ineligibilityReasonCode:
      MinistersHousingIneligibilityReasonEnum.NoIbsCertification,
  },
  mhaNewRequest: {
    mhaEligibility: false,
    ineligibilityReasonCode:
      MinistersHousingIneligibilityReasonEnum.NoIbsCertification,
  },
};

const mhaAndNoException: HcmQuery['hcm'][number] = {
  ...noMhaAndNoException,
  mhaRequest: {
    currentApprovedOverallAmount: 15000,
    boardApprovedOverallAmount: 15000,
    currentTakenAmount: 10000,
    boardApprovedOnDate: '2026-06-01',
  },
  mhaBoardApproval: {
    mhaEligibility: true,
    ineligibilityReasonCode: null,
  },
};

// Italian staff apply for MHI (paper form), so they are intentionally MHA-
// ineligible on the online flow and expect the MHI row to drive the display.
const italianMhiEligible: HcmQuery['hcm'][number] = {
  ...noMhaAndNoException,
  staffInfo: { ...johnDoe, country: 'IT' },
  mhaEit: {
    mhaEligibility: false,
    ineligibilityReasonCode: MinistersHousingIneligibilityReasonEnum.ItalyMhi,
  },
  mhaBoardApproval: {
    mhaEligibility: false,
    ineligibilityReasonCode: MinistersHousingIneligibilityReasonEnum.ItalyMhi,
  },
  mhaNewRequest: {
    mhaEligibility: false,
    ineligibilityReasonCode: MinistersHousingIneligibilityReasonEnum.ItalyMhi,
  },
  mhiEit: { mhiEligibility: true, ineligibilityReasonCode: null },
};

export const singleNoMhaNoException: HcmQuery['hcm'] = [noMhaAndNoException];
export const singleMhaNoException: HcmQuery['hcm'] = [mhaAndNoException];
export const singleItalianMhiEligible: HcmQuery['hcm'] = [italianMhiEligible];
export const marriedMhaAndNoException: HcmQuery['hcm'] = [
  mhaAndNoException,
  {
    ...mhaAndNoException,
    staffInfo: janeDoe,
  },
];
export const marriedNoMhaNoException: HcmQuery['hcm'] = [
  noMhaAndNoException,
  {
    ...noMhaAndNoException,
    staffInfo: janeDoe,
  },
];
export const singleIneligible: HcmQuery['hcm'] = [ineligibleAndNoException];
export const marriedBothIneligible: HcmQuery['hcm'] = [
  ineligibleAndNoException,
  {
    ...ineligibleAndNoException,
    staffInfo: janeDoe,
  },
];
export const marriedUserIneligibleSpouseEligible: HcmQuery['hcm'] = [
  ineligibleAndNoException,
  {
    ...noMhaAndNoException,
    staffInfo: janeDoe,
  },
];
export const marriedUserEligibleSpouseIneligible: HcmQuery['hcm'] = [
  noMhaAndNoException,
  {
    ...ineligibleAndNoException,
    staffInfo: janeDoe,
  },
];
