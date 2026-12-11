import { ThemeProvider } from '@emotion/react';
import { GraphQLError } from 'graphql';
import { MockLinkCallHandler } from 'graphql-ergonomock/dist/apollo/MockLink';
import { merge } from 'lodash';
import { SnackbarProvider } from 'notistack';
import { DeepPartial } from 'ts-essentials';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider, gqlMock } from '__tests__/util/graphqlMocking';
import { StaffAccountQuery } from 'src/components/Shared/StaffAccount/StaffAccount.generated';
import { GetUserQuery } from 'src/components/User/GetUser.generated';
import {
  MinistersHousingIneligibilityReasonEnum,
  SalaryRequestStatusEnum,
  SecaStatusEnum,
  UsStaffGroupEnum,
  UserTypeEnum,
} from 'src/graphql/types.generated';
import { AccountGeographicLocationQuery } from 'src/hooks/AccountGeographicLocation.generated';
import { GoalCalculatorConstantsQuery } from 'src/hooks/goalCalculatorConstants.generated';
import theme from 'src/theme';
import {
  HcmDocument,
  HcmQuery,
  HcmQueryVariables,
} from '../Shared/HcmData/Hcm.generated';
import { mockHcmUnavailable } from '../Shared/HcmData/mockHcmUnavailable';
import { PayrollDatesQuery } from './EffectiveDateStep/PayrollDates.generated';
import {
  EffectiveSalaryCalculationQuery,
  SalaryCalculationQuery,
} from './SalaryCalculatorContext/SalaryCalculation.generated';
import {
  SalaryCalculatorProvider,
  useSalaryCalculator,
} from './SalaryCalculatorContext/SalaryCalculatorContext';
import { GoalSalaryQuery } from './Shared/GoalSalary.generated';
import { GoalMock, goalSalaryQueryMock } from './Shared/goalSalaryMock';
import {
  SubmitSalaryCalculationMutation,
  SubmitSalaryCalculationMutationVariables,
} from './StepNavigation/SubmitSalaryCalculation.generated';

const hcmMock = gqlMock<HcmQuery, HcmQueryVariables>(HcmDocument, {
  mocks: {
    hcm: [
      {
        salaryRequestEligible: true,
        staffInfo: {
          firstName: 'John',
          preferredName: 'John',
          lastName: 'Doe',
          personNumber: '000123456',
          secaStatus: SecaStatusEnum.Seca,
          city: 'Miami',
          country: 'US',
          state: 'FL',
          tenure: 4,
          age: 34,
          dependentChildrenWithHealthcareBenefits: 2,
          primaryPhoneNumber: '555-0123',
          emailAddress: 'john.doe@example.com',
        },
        fourOThreeB: {
          currentRothContributionPercentage: 12,
          currentTaxDeferredContributionPercentage: 5,
          maximumContributionLimit: 45,
        },
        mhaRequest: {
          currentApprovedOverallAmount: 20000,
          boardApprovedOverallAmount: 20000,
          currentTakenAmount: 7200,
        },
        mhaEit: {
          mhaEligibility: true,
          ineligibilityReasonCode: null,
        },
        mhaBoardApproval: {
          mhaEligibility: true,
          ineligibilityReasonCode: null,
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
      },
      {
        salaryRequestEligible: true,
        staffInfo: {
          firstName: 'Jane',
          preferredName: 'Jane',
          lastName: 'Doe',
          personNumber: '000789123',
          secaStatus: SecaStatusEnum.Seca,
          tenure: 1000,
          primaryPhoneNumber: '555-0124',
          emailAddress: 'jane.doe@example.com',
        },
        fourOThreeB: {
          currentRothContributionPercentage: 10,
          currentTaxDeferredContributionPercentage: 8,
          maximumContributionLimit: 47,
        },
        mhaRequest: {
          currentApprovedOverallAmount: 20000,
          boardApprovedOverallAmount: 20000,
          currentTakenAmount: 12000,
        },
        mhaEit: {
          mhaEligibility: true,
          ineligibilityReasonCode: null,
        },
        mhaBoardApproval: {
          mhaEligibility: true,
          ineligibilityReasonCode: null,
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
      },
    ],
  },
}).hcm;
export const hcmUserMock = hcmMock[0];
export const hcmSpouseMock = hcmMock[1];

export type SalaryRequestMock = DeepPartial<
  SalaryCalculationQuery['salaryRequest']
>;

export type EffectiveSalaryRequestMock = DeepPartial<
  EffectiveSalaryCalculationQuery['salaryRequest']
>;

export interface SalaryCalculatorTestWrapperProps {
  salaryRequestMock?: SalaryRequestMock;
  effectiveSalaryRequestMock?: EffectiveSalaryRequestMock;
  hcmUser?: DeepPartial<HcmQuery['hcm'][number]>;
  hcmSpouse?: DeepPartial<HcmQuery['hcm'][number]>;
  onCall?: MockLinkCallHandler;
  children?: React.ReactNode;
  hasSpouse?: boolean;
  payrollDates?: PayrollDatesQuery['payrollDates'];
  editing?: boolean;
  userType?: UserTypeEnum;
  usStaffGroup?: UsStaffGroupEnum;
  accountGeographicLocation?: string | null;
  /** How many HCM calls fail with HCM_UNAVAILABLE before it loads */
  hcmUnavailableCalls?: number;
  /** How many SalaryCalculation calls fail with HCM_UNAVAILABLE before it loads */
  calculationUnavailableCalls?: number;
  /** Makes SalaryCalculation fail with an error other than HCM_UNAVAILABLE */
  calculationError?: boolean;
  /** Makes SubmitSalaryCalculation fail with this error unless its input sets `confirmMhaEnd` */
  submitError?: GraphQLError;
  /** The request SubmitSalaryCalculation returns */
  submittedSalaryRequest?: SalaryRequestMock;
  /** The account list's MPD Goals */
  goals?: GoalMock[];
}

const staffAccountMock = {
  staffAccount: {
    id: '12345',
    name: 'Test Account',
  },
};

const goalCalculatorConstantsMock = {
  constant: {
    mpdGoalGeographicConstants: [
      { location: 'Atlanta, GA' },
      { location: 'Miami, FL' },
    ],
  },
};

const defaultSalaryRequestMock = {
  id: 'salary-request-1',
  status: SalaryRequestStatusEnum.InProgress,
  effectiveDate: '2025-01-01',
  calculations: {
    hardCap: 80000,
    exceptionCap: null,
    combinedCap: 125000,
  },
  spouseCalculations: {
    hardCap: 80000,
  },
  progressiveApprovalTier: null,
  progressiveApprovalTierReason: null,
  // Without these the auto-mock makes every spouse a new staff spouse
  newStaffSpouse: null,
  spousePayOption: null,
  spousePartialSalary: null,
  spousePreviouslyHired: null,
} satisfies SalaryRequestMock;

/** Like the API, submit returns the starting request, now pending, so no field changes by chance */
const submittedRequest = (
  startingRequest: SalaryRequestMock,
  submittedSalaryRequest?: SalaryRequestMock,
): SalaryRequestMock =>
  merge(
    {},
    startingRequest,
    { status: SalaryRequestStatusEnum.Pending },
    submittedSalaryRequest,
  );

export const SalaryCalculatorTestWrapper: React.FC<
  SalaryCalculatorTestWrapperProps
> = ({
  salaryRequestMock,
  effectiveSalaryRequestMock = null,
  hcmUser,
  hcmSpouse,
  onCall,
  children,
  hasSpouse = true,
  payrollDates = [],
  editing = true,
  userType = UserTypeEnum.UsStaff,
  usStaffGroup = UsStaffGroupEnum.SeniorStaff,
  accountGeographicLocation = null,
  hcmUnavailableCalls = 0,
  calculationUnavailableCalls = 0,
  calculationError = false,
  submitError,
  submittedSalaryRequest,
  goals = [],
}) => {
  const hcmUserMerged = merge({}, hcmUserMock, hcmUser);
  const hcmSpouseMerged = merge({}, hcmSpouseMock, hcmSpouse);
  const startingRequest = merge(
    {},
    defaultSalaryRequestMock,
    salaryRequestMock,
    hasSpouse ? undefined : { spouseCalculations: null },
  );
  return (
    <ThemeProvider theme={theme}>
      <SnackbarProvider>
        <TestRouter
          router={{
            query: {
              accountListId: 'account-list-1',
              calculationId: 'salary-request-1',
              ...(editing ? {} : { mode: 'view' }),
            },
          }}
        >
          <GqlMockedProvider<{
            Hcm: HcmQuery;
            PayrollDates: PayrollDatesQuery;
            SalaryCalculation: SalaryCalculationQuery;
            EffectiveSalaryCalculation: EffectiveSalaryCalculationQuery;
            GoalCalculatorConstants: GoalCalculatorConstantsQuery;
            StaffAccount: StaffAccountQuery;
            GetUser: GetUserQuery;
            AccountGeographicLocation: AccountGeographicLocationQuery;
            SubmitSalaryCalculation: SubmitSalaryCalculationMutation;
            GoalSalary: GoalSalaryQuery;
          }>
            mocks={{
              StaffAccount: staffAccountMock,
              GetUser: {
                user: {
                  userType,
                  usStaffGroup,
                },
              },
              AccountGeographicLocation: {
                accountList: {
                  settings: {
                    geographicLocation: accountGeographicLocation,
                  },
                },
              },
              PayrollDates: {
                payrollDates,
              },
              GoalSalary: goalSalaryQueryMock(goals),
              EffectiveSalaryCalculation: {
                salaryRequest: effectiveSalaryRequestMock,
              },
              GoalCalculatorConstants: goalCalculatorConstantsMock,
              Hcm: {
                hcm: mockHcmUnavailable(
                  hasSpouse
                    ? [hcmUserMerged, hcmSpouseMerged]
                    : [hcmUserMerged],
                  hcmUnavailableCalls,
                ),
              },
              SalaryCalculation: {
                salaryRequest: calculationError
                  ? ((() => {
                      throw new Error('Salary calculation is unavailable');
                    }) as never)
                  : (mockHcmUnavailable(
                      startingRequest as never,
                      calculationUnavailableCalls,
                    ) as never),
              },
              SubmitSalaryCalculation: {
                submitSalaryRequest: ((
                  _root: unknown,
                  { input }: SubmitSalaryCalculationMutationVariables,
                ) => {
                  if (submitError && !input.confirmMhaEnd) {
                    throw submitError;
                  }
                  return {
                    salaryRequest: submittedRequest(
                      startingRequest,
                      submittedSalaryRequest,
                    ),
                  };
                }) as never,
              },
            }}
            onCall={onCall}
          >
            <SalaryCalculatorProvider>{children}</SalaryCalculatorProvider>
          </GqlMockedProvider>
        </TestRouter>
      </SnackbarProvider>
    </ThemeProvider>
  );
};

/** Renders once HCM data loads, which comes after the calculation, so tests can wait for both */
export const HcmLoaded: React.FC = () =>
  useSalaryCalculator().hcmUser ? <span>HCM loaded</span> : null;
