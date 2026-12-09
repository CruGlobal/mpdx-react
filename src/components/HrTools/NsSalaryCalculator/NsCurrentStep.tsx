import React from 'react';
import { useNsSalaryCalculator } from './NsSalaryCalculatorContext';
import { NsPayStep } from './Pay/NsPayStep';
import { NsReceiptStep } from './Receipt/NsReceiptStep';
import { NsSalaryLinesStep } from './SalaryLines/NsSalaryLinesStep';
import { NsSummaryStep } from './Summary/NsSummaryStep';
import { NsYourInformationStep } from './YourInformation/NsYourInformationStep';

export const NsCurrentStep: React.FC = () => {
  const { currentIndex } = useNsSalaryCalculator();

  const steps = [
    <NsYourInformationStep key="your-information" />,
    <NsSalaryLinesStep key="salary-calculation" />,
    <NsPayStep key="pay" />,
    <NsSummaryStep key="summary" />,
    <NsReceiptStep key="receipt" />,
  ];

  return steps[currentIndex] ?? null;
};
