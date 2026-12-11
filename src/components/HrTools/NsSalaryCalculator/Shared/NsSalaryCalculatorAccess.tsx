import React from 'react';
import Loading from 'src/components/Loading';
import { LimitedAccess } from 'src/components/Shared/LimitedAccess/LimitedAccess';
import { useDeveloperBypass } from 'src/hooks/useDeveloperBypass';
import { useNsSalaryCalculatorAccess } from 'src/hooks/useNsSalaryCalculatorAccess';

interface NsSalaryCalculatorAccessProps {
  children: React.ReactElement;
}

/**
 * Shows the form's pages only when the menu would show the form, which
 * includes the API's switch for new staff. Developers still get through, as
 * for every HR Tools item.
 */
export const NsSalaryCalculatorAccess: React.FC<
  NsSalaryCalculatorAccessProps
> = ({ children }) => {
  const { canUseNsSalaryCalculator, loading } = useNsSalaryCalculatorAccess();
  const developerBypass = useDeveloperBypass();

  if (developerBypass || canUseNsSalaryCalculator) {
    return children;
  }
  if (loading) {
    return <Loading loading />;
  }
  return <LimitedAccess />;
};
