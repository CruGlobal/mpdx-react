import React from 'react';
import { render } from '@testing-library/react';
import {
  HcmLoaded,
  SalaryCalculatorTestWrapper,
  SalaryCalculatorTestWrapperProps,
} from 'src/components/HrTools/SalaryCalculator/SalaryCalculatorTestWrapper';
import { AutosaveForm } from 'src/components/Shared/Autosave/AutosaveForm';

// The API's new staff spouse (mpdx_api #3916). The query doesn't ask for these fields until the build,
// so the mocks are built untyped and the answer keys typecheck today.
export interface NewStaffSpouseMock {
  payOptions: string[];
  payOption: string | null;
  delayedPayroll: boolean;
  previouslyHiredRequired: boolean;
  fullSalary: number;
  salary: number;
}

// Not hired yet: every choice, and "hired before" is asked. Line 11 is $42,000.
export const notHiredYet: NewStaffSpouseMock = {
  payOptions: ['FULL', 'PARTIAL', 'DELAYED'],
  payOption: 'FULL',
  delayedPayroll: false,
  previouslyHiredRequired: true,
  fullSalary: 42000,
  salary: 42000,
};

// Hired by HR, still raising support: no Delayed Payroll, no "hired before" question
export const hiredRaisingSupport: NewStaffSpouseMock = {
  ...notHiredYet,
  payOptions: ['FULL', 'PARTIAL'],
  previouslyHiredRequired: false,
};

// HR set Delayed Payroll: the only choice; the household counts single with the single cap
export const forcedDelayed: NewStaffSpouseMock = {
  payOptions: ['DELAYED'],
  payOption: 'DELAYED',
  delayedPayroll: true,
  previouslyHiredRequired: false,
  fullSalary: 42000,
  salary: 0,
};

// The spouse's HCM row: not able to use the form on their own (not hired as active staff). It keeps the
// wrapper's board-approved MHA (merged from hcmSpouseMock), which must not show, an HCM 403(b) rate (7%) that differs
// from the goal's (6.25%), and a current salary ($31,234) that must not show for them
export const newStaffHcmSpouse: SalaryCalculatorTestWrapperProps['hcmSpouse'] =
  {
    salaryRequestEligible: false,
    currentSalary: { grossSalaryAmount: 31234 },
    fourOThreeB: {
      currentTaxDeferredContributionPercentage: 7,
      currentRothContributionPercentage: 0,
    },
  };

interface RenderOptions
  extends Omit<SalaryCalculatorTestWrapperProps, 'salaryRequestMock'> {
  newStaffSpouse?: NewStaffSpouseMock | null;
  salaryRequest?: Record<string, unknown>;
}

export const salaryRequestFor = (
  newStaffSpouse: NewStaffSpouseMock | null,
  salaryRequest: Record<string, unknown> = {},
): Record<string, unknown> => ({
  newStaffSpouse,
  spousePayOption: newStaffSpouse?.payOption ?? null,
  spousePartialSalary: null,
  spousePreviouslyHired: null,
  ...(newStaffSpouse?.delayedPayroll
    ? { spouseCalculations: null, calculations: { combinedCap: 85000 } }
    : {
        spouseCalculations: {
          contributing403bFraction: 0.0625,
          contributingTaxDeferredFraction: 0.0625,
          minimumRequestedSalary: 20003,
          minimumRequiredSalary: 20002,
        },
      }),
  ...salaryRequest,
});

export const renderStep = (
  step: React.ReactElement,
  {
    newStaffSpouse = notHiredYet,
    salaryRequest = {},
    ...props
  }: RenderOptions = {},
) =>
  render(
    <SalaryCalculatorTestWrapper
      salaryRequestMock={
        salaryRequestFor(newStaffSpouse, salaryRequest) as never
      }
      hcmSpouse={newStaffSpouse ? newStaffHcmSpouse : undefined}
      {...props}
    >
      <HcmLoaded />
      <AutosaveForm>{step}</AutosaveForm>
    </SalaryCalculatorTestWrapper>,
  );

// Every UpdateSalaryCalculation the form sent, by its attributes
export const savedAttributes = (onCall: jest.Mock): Record<string, unknown>[] =>
  onCall.mock.calls
    .map(([{ operation }]) => operation)
    .filter(
      (operation) => operation.operationName === 'UpdateSalaryCalculation',
    )
    .map((operation) => operation.variables.input?.attributes ?? {});

// The senior chose Delayed Payroll: the API returns it as on Delayed Payroll, with every choice still open
export const chosenDelayed: NewStaffSpouseMock = {
  ...notHiredYet,
  payOption: 'DELAYED',
  delayedPayroll: true,
  salary: 0,
};
