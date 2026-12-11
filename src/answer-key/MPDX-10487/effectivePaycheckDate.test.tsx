import React from 'react';
import { render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

const paycheckRow = (getByText: ReturnType<typeof render>['getByText']) =>
  getByText('Effective for Paycheck Dated').closest('tr');

// The after-submit page shows the summary cards once the person asks to view the copy
const renderReceipt = (props: SalaryCalculatorTestWrapperProps) => {
  const result = render(
    <SalaryCalculatorTestWrapper {...props}>
      <ReceiptStep />
    </SalaryCalculatorTestWrapper>,
  );
  result
    .findByRole('button', { name: /View or print a copy/ })
    .then((button) => userEvent.click(button));
  return result;
};

describe('MPDX-10487 paycheck date of the request’s own period', () => {
  it('AC1: the after-submit page shows the paycheck date of an approved request', async () => {
    const { findByText, getByText } = renderReceipt(approvedProps);

    await findByText('Effective for Paycheck Dated');
    await waitFor(() =>
      expect(paycheckRow(getByText)).toHaveTextContent('12/15/2026'),
    );
  });

  it('AC2: a reopened approved request shows the paycheck date on the summary', async () => {
    const { findByText, getByText } = render(
      <SalaryCalculatorTestWrapper {...approvedProps} editing={false}>
        <SummaryStep />
      </SalaryCalculatorTestWrapper>,
    );

    await findByText('Effective for Paycheck Dated');
    await waitFor(() =>
      expect(paycheckRow(getByText)).toHaveTextContent('12/15/2026'),
    );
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

  it('AC4: the pick list date wins while the period can still be picked', async () => {
    const { findByText, getByText } = renderReceipt({
      salaryRequestMock: {
        status: SalaryRequestStatusEnum.InProgress,
        effectiveDate: '2026-12-01',
        ...paycheckDate('2026-12-20'),
      },
      payrollDates: [
        { startDate: '2026-12-01', regularProcessDate: '2026-12-15' },
      ],
    });

    await findByText('Effective for Paycheck Dated');
    await waitFor(() =>
      expect(paycheckRow(getByText)).toHaveTextContent('12/15/2026'),
    );
    expect(paycheckRow(getByText)).not.toHaveTextContent('12/20/2026');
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
      const { findByText } = renderReceipt(emptyProps);

      const label = await findByText('Effective for Paycheck Dated');
      const cells = within(label.closest('tr')!).getAllByRole('cell');
      expect(cells[cells.length - 1]).toHaveTextContent(/^$/);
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

    await waitFor(() => expect(getAllByRole('option')).toHaveLength(1));
    expect(getAllByRole('option')[0]).toHaveTextContent('Dec 31, 2026');
  });
});
