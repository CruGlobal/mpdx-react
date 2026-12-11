// Shared setup for the RequestedSalaryCard tests
import React from 'react';
import { DeepPartial } from 'ts-essentials';
import { AutosaveForm } from 'src/components/Shared/Autosave/AutosaveForm';
import { SalaryCalculationQuery } from '../../SalaryCalculatorContext/SalaryCalculation.generated';
import {
  EffectiveSalaryRequestMock,
  HcmLoaded,
  SalaryCalculatorTestWrapper,
  SalaryCalculatorTestWrapperProps,
  hcmUserMock,
} from '../../SalaryCalculatorTestWrapper';
import { RequestedSalaryCard } from './RequestedSalaryCard';

export const defaultSalaryMock: DeepPartial<
  SalaryCalculationQuery['salaryRequest']
> = {
  calculations: {
    minimumRequiredSalary: 10002,
    minimumRequestedSalary: 10003,
    effectiveCap: 10004,
    non403bFraction: 0.851,
    secaEstimatedFraction: 0,
  },
  spouseCalculations: {
    minimumRequiredSalary: 20002,
    minimumRequestedSalary: 20003,
    effectiveCap: 20004,
    non403bFraction: 0.9,
    secaEstimatedFraction: 0.1,
  },
};

export const approvedSalaryMock: EffectiveSalaryRequestMock = {
  personNumber: hcmUserMock.staffInfo.personNumber,
  salary: 11111,
  spouseSalary: 22222,
};

export const TestComponent: React.FC<SalaryCalculatorTestWrapperProps> = ({
  effectiveSalaryRequestMock = approvedSalaryMock,
  ...props
}) => (
  <SalaryCalculatorTestWrapper
    salaryRequestMock={defaultSalaryMock}
    effectiveSalaryRequestMock={effectiveSalaryRequestMock}
    hcmUser={{
      currentSalary: { grossSalaryAmount: 10001 },
    }}
    hcmSpouse={{
      currentSalary: { grossSalaryAmount: 20001 },
    }}
    {...props}
  >
    <HcmLoaded />
    <AutosaveForm>
      <RequestedSalaryCard />
    </AutosaveForm>
  </SalaryCalculatorTestWrapper>
);
