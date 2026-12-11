import React from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Settings } from 'luxon';
import { EffectiveDateStep } from 'src/components/HrTools/SalaryCalculator/EffectiveDateStep/EffectiveDateStep';
import { ReceiptStep } from 'src/components/HrTools/SalaryCalculator/Receipt/Receipt';
import {
  SalaryCalculatorTestWrapper,
  SalaryCalculatorTestWrapperProps,
} from 'src/components/HrTools/SalaryCalculator/SalaryCalculatorTestWrapper';
import { EffectiveDateNote } from 'src/components/HrTools/SalaryCalculator/Shared/EffectiveDateNote';
import { SummaryStep } from 'src/components/HrTools/SalaryCalculator/Summary/Summary';
import { SalaryRequestStatusEnum } from 'src/graphql/types.generated';

// The request's own paycheck date from the API. Spread in so the mock type,
// which doesn't know the field until the build selects it, accepts it.
const paycheckDate = (date: string | null) => ({ effectivePaycheckDate: date });

// An under-cap request approved at submit: its own 12/1 period has dropped
// out of the pick list, which now starts at 12/16.
const approvedProps: SalaryCalculatorTestWrapperProps = {
  salaryRequestMock: {
    status: SalaryRequestStatusEnum.Approved,
    effectiveDate: '2026-12-01',
    ...paycheckDate('2026-12-15'),
  },
  payrollDates: [{ startDate: '2026-12-16', regularProcessDate: '2026-12-31' }],
};

// A request not yet approved: its period is still in the pick list, and the
// API's date differs so the test can tell which one is shown.
const pickableProps: SalaryCalculatorTestWrapperProps = {
  salaryRequestMock: {
    status: SalaryRequestStatusEnum.InProgress,
    effectiveDate: '2026-12-01',
    ...paycheckDate('2026-12-20'),
  },
  payrollDates: [{ startDate: '2026-12-01', regularProcessDate: '2026-12-15' }],
};

// The after-submit page shows the summary cards once the person asks to view the copy
const renderReceipt = async (props: SalaryCalculatorTestWrapperProps) => {
  const result = render(
    <SalaryCalculatorTestWrapper {...props}>
      <ReceiptStep />
    </SalaryCalculatorTestWrapper>,
  );
  userEvent.click(
    await result.findByRole('button', { name: /View or print a copy/ }),
  );
  return result;
};

const paycheckRowName = /Effective for Paycheck Dated/;

describe('MPDX-10487 paycheck date of the request’s own period', () => {
  const defaultZone = Settings.defaultZone;

  beforeEach(() => {
    // Tests run in UTC; staff are in US zones, where a date read as UTC midnight shows the day before
    Settings.defaultZone = 'America/New_York';
  });

  afterEach(() => {
    Settings.defaultZone = defaultZone;
  });

  it('AC1: the after-submit page shows the paycheck date of an approved request', async () => {
    const { findByRole } = await renderReceipt(approvedProps);

    const row = await findByRole('row', { name: paycheckRowName });
    await waitFor(() => expect(row).toHaveTextContent('12/15/2026'));
  });

  it('AC2: a reopened approved request shows the paycheck date on the summary', async () => {
    const { findByRole } = render(
      <SalaryCalculatorTestWrapper {...approvedProps} editing={false}>
        <SummaryStep />
      </SalaryCalculatorTestWrapper>,
    );

    const row = await findByRole('row', { name: paycheckRowName });
    await waitFor(() => expect(row).toHaveTextContent('12/15/2026'));
  });

  it('AC3: a reopened approved request shows the paycheck date in the section note', async () => {
    const { findByRole } = render(
      <SalaryCalculatorTestWrapper {...approvedProps} editing={false}>
        <EffectiveDateNote />
      </SalaryCalculatorTestWrapper>,
    );

    expect(await findByRole('note')).toHaveTextContent(
      'Values shown reflect the paycheck dated 12/15/2026.',
    );
  });

  describe('AC4: the pick list date wins while the period can still be picked', () => {
    it('on the summary line', async () => {
      const { findByRole } = await renderReceipt(pickableProps);

      const row = await findByRole('row', { name: paycheckRowName });
      await waitFor(() => expect(row).toHaveTextContent('12/15/2026'));
      expect(row).not.toHaveTextContent('12/20/2026');
    });

    it('in the section note', async () => {
      const { findByRole } = render(
        <SalaryCalculatorTestWrapper {...pickableProps}>
          <EffectiveDateNote />
        </SalaryCalculatorTestWrapper>,
      );

      expect(await findByRole('note')).toHaveTextContent(
        'Values shown reflect the paycheck dated 12/15/2026.',
      );
    });
  });

  describe('AC5: no paycheck date anywhere', () => {
    const emptyProps: SalaryCalculatorTestWrapperProps = {
      salaryRequestMock: {
        status: SalaryRequestStatusEnum.Approved,
        effectiveDate: '2026-12-01',
        ...paycheckDate(null),
      },
      payrollDates: [],
    };

    it('leaves the summary line blank', async () => {
      const { findByRole } = await renderReceipt(emptyProps);

      expect(
        await findByRole('row', { name: paycheckRowName }),
      ).toHaveTextContent(/^Effective for Paycheck Dated$/);
    });

    it('shows no section note', async () => {
      const { findByText, queryByRole } = render(
        <SalaryCalculatorTestWrapper {...emptyProps}>
          <EffectiveDateNote />
          <span>loaded</span>
        </SalaryCalculatorTestWrapper>,
      );

      await findByText('loaded');
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(queryByRole('note')).not.toBeInTheDocument();
    });
  });

  it('AC6: the picker does not offer the approved period again', async () => {
    const { findByRole, getAllByRole } = render(
      <SalaryCalculatorTestWrapper {...approvedProps}>
        <EffectiveDateStep />
      </SalaryCalculatorTestWrapper>,
    );

    userEvent.click(await findByRole('combobox', { name: 'Effective date' }));

    await waitFor(() =>
      expect(
        getAllByRole('option').map((option) => option.textContent),
      ).toEqual(['Dec 31, 2026']),
    );
  });
});
