import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { GraphQLError } from 'graphql';
import { MockLinkCallHandler } from 'graphql-ergonomock/dist/apollo/MockLink';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { AutosaveForm } from 'src/components/Shared/Autosave/AutosaveForm';
import {
  SalaryRequestFormType,
  SalaryRequestPayOption,
  SalaryRequestStatusEnum,
} from 'src/graphql/types.generated';
import theme from 'src/theme';
import { PayrollDatesQuery } from '../SalaryCalculator/EffectiveDateStep/PayrollDates.generated';
import { HcmQuery } from '../Shared/HcmData/Hcm.generated';
import {
  NsCalculationFieldsFragment,
  NsSalaryCalculationQuery,
  SubmitNsSalaryCalculationMutation,
} from './NsSalaryCalculation.generated';
import {
  NsSalaryCalculatorProvider,
  NsSalaryRequest,
  useNsSalaryCalculator,
} from './NsSalaryCalculatorContext';

/** Avery's lines from the API's paper-form example: Philadelphia, PA, SECA 22%, 403(b) 7% */
export const averyCalculations: NsCalculationFieldsFragment = {
  annualBase: 29500,
  additionalSalary: 11800,
  multiplierIncrement: 0.4,
  baseSubtotal: 41300,
  geographicAdjustment: 11564,
  geographicMultiplier: 0.28,
  tenureAdjustment: 0,
  capSubtotal: 52864,
  secaFraction: 0.22,
  capSeca: 11630.08,
  capWithSeca: 64494.08,
  capPercentage403b: 0.07,
  maximumAllowableSalary: 69348.47,
  salary: 42776,
  seca: 9410.72,
  salaryWithSeca: 52186.72,
  percentage403b: 0.07,
  grossSalary: 56114.75,
  salaryCap: 56114.75,
  tempSalary: null,
  tempSeca: null,
  tempWithSeca: null,
  tempGross: null,
  requestedGross: 56114.75,
};

/** A joining spouse whose own 403(b) rate (10%) differs from the standard rate (7%) */
export const jordanCalculations: NsCalculationFieldsFragment = {
  ...averyCalculations,
  multiplierIncrement: 0,
  additionalSalary: 0,
  salary: 30000,
  percentage403b: 0.1,
  grossSalary: 40666.67,
  salaryCap: 40666.67,
  requestedGross: 40666.67,
};

export const hcmPerson = (
  firstName: string,
  preferredName: string | null = firstName,
) => ({
  staffInfo: {
    firstName,
    preferredName,
    lastName: 'Lee',
    primaryPhoneNumber: '555-0101',
    emailAddress: `${firstName.toLowerCase()}.lee@example.com`,
  },
});

/**
 * single: Avery alone. joining: Avery and Jordan both join staff. senior: Avery joins and the
 * spouse, Sam, is senior staff (HCM returns Sam, but the request has no spouse calculations).
 */
export type NsHousehold = 'single' | 'joining' | 'senior';

export interface NsSalaryCalculatorTestWrapperProps {
  household?: NsHousehold;
  request?: Partial<NsSalaryRequest>;
  /** HCM records in place of the household's, e.g. to leave out a spouse or a preferred name */
  hcm?: ReturnType<typeof hcmPerson>[];
  /** Makes SubmitNsSalaryCalculation fail with this error */
  submitError?: GraphQLError;
  onCall?: MockLinkCallHandler;
  children?: React.ReactNode;
}

export const NsSalaryCalculatorTestWrapper: React.FC<
  NsSalaryCalculatorTestWrapperProps
> = ({
  household = 'single',
  request,
  hcm: hcmOverride,
  submitError,
  onCall,
  children,
}) => {
  const salaryRequest = {
    id: 'ns-request-1',
    requestType: SalaryRequestFormType.NewStaff,
    status: SalaryRequestStatusEnum.InProgress,
    effectiveDate: '2027-01-01',
    location: 'Philadelphia, PA',
    previouslyHired: false,
    payOption: SalaryRequestPayOption.Full,
    partialSalary: null,
    // A joining spouse answers for themselves; nobody else has spouse answers
    spousePreviouslyHired: household === 'joining' ? false : null,
    spousePayOption:
      household === 'joining' ? SalaryRequestPayOption.Full : null,
    spousePartialSalary: null,
    phoneNumber: '555-0101',
    emailAddress: 'avery.lee@example.com',
    submittedAt: null,
    updatedAt: '2026-12-02T15:00:00Z',
    newStaffCalculations: averyCalculations,
    spouseNewStaffCalculations:
      household === 'joining' ? jordanCalculations : null,
    ...request,
  };
  const hcm = hcmOverride ?? [
    hcmPerson('Avery'),
    ...(household === 'joining' ? [hcmPerson('Jordan')] : []),
    ...(household === 'senior' ? [hcmPerson('Sam')] : []),
  ];

  return (
    <ThemeProvider theme={theme}>
      <SnackbarProvider>
        <TestRouter
          router={{
            query: {
              accountListId: 'account-list-1',
              calculationId: 'ns-request-1',
            },
          }}
        >
          <GqlMockedProvider<{
            NsSalaryCalculation: NsSalaryCalculationQuery;
            Hcm: HcmQuery;
            PayrollDates: PayrollDatesQuery;
            SubmitNsSalaryCalculation: SubmitNsSalaryCalculationMutation;
          }>
            mocks={{
              NsSalaryCalculation: { salaryRequest },
              Hcm: { hcm },
              PayrollDates: {
                payrollDates: [
                  { startDate: '2027-01-01', regularProcessDate: '2027-01-15' },
                ],
              },
              SubmitNsSalaryCalculation: {
                submitSalaryRequest: (() => {
                  if (submitError) {
                    throw submitError;
                  }
                  return {
                    salaryRequest: {
                      id: 'ns-request-1',
                      status: SalaryRequestStatusEnum.Pending,
                      submittedAt: '2026-12-09T16:00:00Z',
                    },
                  };
                }) as never,
              },
            }}
            onCall={onCall}
          >
            <NsSalaryCalculatorProvider>
              <AutosaveForm>{children}</AutosaveForm>
            </NsSalaryCalculatorProvider>
          </GqlMockedProvider>
        </TestRouter>
      </SnackbarProvider>
    </ThemeProvider>
  );
};

/** Renders once HCM data loads, which comes after the request, so tests can wait for both */
export const NsHcmLoaded: React.FC = () =>
  useNsSalaryCalculator().user ? <span>HCM loaded</span> : null;

/** The current step index, so tests can check that the form moved on or stayed put */
export const NsCurrentIndex: React.FC = () => (
  <span data-testid="current-index">
    {useNsSalaryCalculator().currentIndex}
  </span>
);
