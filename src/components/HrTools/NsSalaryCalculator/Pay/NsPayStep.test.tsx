import React from 'react';
import { render } from '@testing-library/react';
import { SalaryRequestPayOption } from 'src/graphql/types.generated';
import {
  NsHcmLoaded,
  NsSalaryCalculatorTestWrapper,
  NsSalaryCalculatorTestWrapperProps,
  averyCalculations,
  jordanCalculations,
} from '../NsSalaryCalculatorTestWrapper';
import { NsPayStep } from './NsPayStep';

const ZERO_SALARY = 'Salary cannot be $0 unless you choose Delayed Payroll.';

const renderPayStep = (props: NsSalaryCalculatorTestWrapperProps = {}) =>
  render(
    <NsSalaryCalculatorTestWrapper {...props}>
      <NsHcmLoaded />
      <NsPayStep />
    </NsSalaryCalculatorTestWrapper>,
  );

/** Household D: Avery's line 11 is $0 */
const zeroSalaryRequest = (payOption: SalaryRequestPayOption) => ({
  payOption,
  newStaffCalculations: { ...averyCalculations, salary: 0 },
});

describe('NsPayStep', () => {
  it.each([SalaryRequestPayOption.Full, SalaryRequestPayOption.Partial])(
    'shows the $0 salary error for %s',
    async (payOption) => {
      const { findByText } = renderPayStep({
        request: zeroSalaryRequest(payOption),
      });
      await findByText('HCM loaded');

      expect(await findByText(ZERO_SALARY)).toBeInTheDocument();
    },
  );

  it("shows the $0 salary error when only the joining spouse's line 11 is $0", async () => {
    const { findByText } = renderPayStep({
      household: 'joining',
      request: {
        spouseNewStaffCalculations: { ...jordanCalculations, salary: 0 },
      },
    });
    await findByText('HCM loaded');

    expect(await findByText(ZERO_SALARY)).toBeInTheDocument();
  });

  it('allows Delayed Payroll with a $0 salary', async () => {
    const { findByText, queryByText } = renderPayStep({
      request: {
        ...zeroSalaryRequest(SalaryRequestPayOption.Delayed),
        effectiveDate: null,
      },
    });
    await findByText('HCM loaded');

    expect(
      await findByText('No pay until you are fully hired'),
    ).toBeInTheDocument();
    expect(queryByText(ZERO_SALARY)).not.toBeInTheDocument();
  });

  it('shows no $0 salary error when line 11 has pay', async () => {
    const { findByText, findByRole, queryByText } = renderPayStep();
    await findByText('HCM loaded');

    expect(
      await findByRole('columnheader', { name: 'Avery' }),
    ).toBeInTheDocument();
    expect(queryByText(ZERO_SALARY)).not.toBeInTheDocument();
  });
});
