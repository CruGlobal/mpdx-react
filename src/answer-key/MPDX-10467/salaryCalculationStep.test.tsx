import React from 'react';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SalaryCalculationStep } from 'src/components/HrTools/SalaryCalculator/SalaryCalculation/SalaryCalculation';
import { userOverMock } from 'src/components/HrTools/SalaryCalculator/SalaryCalculation/spouseCapFirstTestUtils';
import {
  chosenDelayed,
  forcedDelayed,
  hiredRaisingSupport,
  notHiredYet,
  renderStep,
  savedAttributes,
} from './seniorSpouseSetup';

const step = <SalaryCalculationStep />;

// The Delayed Payroll notice: the alert that says the spouse is paid $0
const findDelayedNotice = async () =>
  (await screen.findAllByRole('alert')).find((alert) =>
    /\$0/.test(alert.textContent ?? ''),
  );

describe('MPDX-10467 Salary Calculation step with a new staff spouse', () => {
  it('AC1: shows the spouse salary from the goal, not as a field, with a note about the MPD Coach', async () => {
    const { findByText, queryByRole, getByText, findByRole } = renderStep(step);

    expect(await findByText('$42,000.00')).toBeInTheDocument();
    expect(getByText(/MPD Coach/)).toBeInTheDocument();
    // The senior's own salary is still a field
    expect(
      await findByRole('textbox', { name: /^Requested salary/ }),
    ).toBeInTheDocument();
    expect(
      queryByRole('textbox', { name: /Spouse requested salary/ }),
    ).not.toBeInTheDocument();
  });

  it("AC8: leaves out the spouse's lowest-allowed and current salary", async () => {
    const { findByText, queryByText } = renderStep(step);

    await findByText('$42,000.00');
    expect(queryByText(/20,003/)).not.toBeInTheDocument();
    expect(queryByText(/31,234/)).not.toBeInTheDocument();
  });

  it('AC2: offers Full, Partial and Delayed to a spouse not hired yet', async () => {
    const { findByRole, getByRole } = renderStep(step);

    expect(await findByRole('radio', { name: /Full Pay/ })).toBeInTheDocument();
    expect(getByRole('radio', { name: /Partial Pay/ })).toBeInTheDocument();
    expect(getByRole('radio', { name: /Delayed Payroll/ })).toBeInTheDocument();
  });

  it('AC2: offers only Full and Partial to a spouse HR hired who is raising support', async () => {
    const { findByRole, queryByRole } = renderStep(step, {
      newStaffSpouse: hiredRaisingSupport,
    });

    expect(await findByRole('radio', { name: /Full Pay/ })).toBeInTheDocument();
    expect(queryByRole('radio', { name: /Partial Pay/ })).toBeInTheDocument();
    expect(
      queryByRole('radio', { name: /Delayed Payroll/ }),
    ).not.toBeInTheDocument();
  });

  it('AC3: shows the stored choice as selected', async () => {
    const { findByRole } = renderStep(step, {
      newStaffSpouse: { ...notHiredYet, payOption: 'PARTIAL', salary: 0 },
    });

    expect(await findByRole('radio', { name: /Partial Pay/ })).toBeChecked();
  });

  it('AC3: saves the spouse pay choice right away, without a typed spouse salary', async () => {
    const onCall = jest.fn();
    const { findByRole } = renderStep(step, {
      onCall,
      newStaffSpouse: { ...notHiredYet, payOption: null },
    });

    userEvent.click(await findByRole('radio', { name: /Full Pay/ }));

    await waitFor(() =>
      expect(onCall).toHaveGraphqlOperation('UpdateSalaryCalculation', {
        input: { attributes: { spousePayOption: 'FULL' } },
      }),
    );
    expect(
      savedAttributes(onCall).some(
        (attributes) => 'spouseSalary' in attributes,
      ),
    ).toBe(false);
  });

  describe('AC4: partial pay amount', () => {
    const partial = {
      newStaffSpouse: { ...notHiredYet, payOption: 'PARTIAL', salary: 0 },
    };

    const typeAmount = async (amount: string) => {
      const field = await screen.findByRole('textbox', { name: /partial/i });
      userEvent.clear(field);
      userEvent.type(field, amount);
      userEvent.tab();
      return field;
    };

    it('shows the amount field only on Partial Pay', async () => {
      const { findByRole, queryByRole } = renderStep(step);

      userEvent.click(await findByRole('radio', { name: /Partial Pay/ }));
      expect(
        await findByRole('textbox', { name: /partial/i }),
      ).toBeInTheDocument();
      userEvent.click(await findByRole('radio', { name: /Full Pay/ }));
      await waitFor(() =>
        expect(
          queryByRole('textbox', { name: /partial/i }),
        ).not.toBeInTheDocument(),
      );
    });

    it('refuses an amount under $1,200', async () => {
      const onCall = jest.fn();
      renderStep(step, { ...partial, onCall });

      const field = await typeAmount('1199.99');

      await waitFor(() =>
        expect(field).toHaveAttribute('aria-invalid', 'true'),
      );
      expect(onCall).not.toHaveGraphqlOperation('UpdateSalaryCalculation', {
        input: { attributes: { spousePartialSalary: 1199.99 } },
      });
    });

    it('refuses an amount over the full amount', async () => {
      const onCall = jest.fn();
      renderStep(step, { ...partial, onCall });

      const field = await typeAmount('42000.01');

      await waitFor(() =>
        expect(field).toHaveAttribute('aria-invalid', 'true'),
      );
      expect(onCall).not.toHaveGraphqlOperation('UpdateSalaryCalculation', {
        input: { attributes: { spousePartialSalary: 42000.01 } },
      });
    });

    it.each([
      ['1200', 1200],
      ['42000', 42000],
    ])('saves %s', async (typed, saved) => {
      const onCall = jest.fn();
      renderStep(step, { ...partial, onCall });

      const field = await typeAmount(typed);

      await waitFor(() =>
        expect(onCall).toHaveGraphqlOperation('UpdateSalaryCalculation', {
          input: { attributes: { spousePartialSalary: saved } },
        }),
      );
      expect(field).not.toHaveAttribute('aria-invalid', 'true');
      expect(
        savedAttributes(onCall).some(
          (attributes) => 'spouseSalary' in attributes,
        ),
      ).toBe(false);
    });

    it('shows the partial amount as the spouse salary', async () => {
      const { findByText } = renderStep(step, {
        newStaffSpouse: { ...notHiredYet, payOption: 'PARTIAL', salary: 20000 },
        salaryRequest: { spousePartialSalary: 20000 },
      });

      expect(await findByText('$20,000.00')).toBeInTheDocument();
    });
  });

  describe('AC5: hired before', () => {
    it('asks and saves the answer', async () => {
      const onCall = jest.fn();
      const { findByRole } = renderStep(step, { onCall });

      const question = await findByRole('radiogroup', {
        name: 'Has Cru hired your spouse before?',
      });
      userEvent.click(within(question).getByRole('radio', { name: 'No' }));

      await waitFor(() =>
        expect(onCall).toHaveGraphqlOperation('UpdateSalaryCalculation', {
          input: { attributes: { spousePreviouslyHired: false } },
        }),
      );
    });

    it('blocks Delayed Payroll for someone Cru hired before', async () => {
      const { findByRole, getByText } = renderStep(step, {
        salaryRequest: { spousePreviouslyHired: true },
      });

      expect(
        await findByRole('radio', { name: /Delayed Payroll/ }),
      ).toBeDisabled();
      expect(getByText(/never hired/i)).toBeInTheDocument();
    });

    it('clears a Delayed Payroll choice in the same save when the answer becomes yes', async () => {
      const onCall = jest.fn();
      const { findByRole } = renderStep(step, {
        onCall,
        newStaffSpouse: chosenDelayed,
        salaryRequest: { spousePreviouslyHired: false },
      });

      const question = await findByRole('radiogroup', {
        name: 'Has Cru hired your spouse before?',
      });
      userEvent.click(within(question).getByRole('radio', { name: 'Yes' }));

      await waitFor(() =>
        expect(onCall).toHaveGraphqlOperation('UpdateSalaryCalculation', {
          input: {
            attributes: { spousePreviouslyHired: true, spousePayOption: null },
          },
        }),
      );
    });

    it('does not ask a spouse HR already hired', async () => {
      const { findByRole, queryByRole } = renderStep(step, {
        newStaffSpouse: hiredRaisingSupport,
      });

      await findByRole('radio', { name: /Full Pay/ });
      expect(
        queryByRole('radiogroup', {
          name: 'Has Cru hired your spouse before?',
        }),
      ).not.toBeInTheDocument();
    });
  });

  describe('AC6: Delayed Payroll', () => {
    const expectNoSpouseColumn = () => {
      expect(
        screen.queryByRole('textbox', { name: /Spouse requested salary/ }),
      ).not.toBeInTheDocument();
      expect(screen.queryByText('$42,000.00')).not.toBeInTheDocument();
      expect(screen.queryByText('$0.00')).not.toBeInTheDocument();
      expect(
        screen.queryAllByRole('columnheader', { name: /Jane/ }),
      ).toHaveLength(0);
    };

    it('set by HR: no spouse column; $0, the single limit, and how to come off it', async () => {
      renderStep(step, { newStaffSpouse: forcedDelayed });

      const notice = await findDelayedNotice();
      expect(notice).toBeDefined();
      expect(notice).toHaveTextContent(/single/i);
      expect(notice).toHaveTextContent(/\$85,000/);
      expect(notice).toHaveTextContent(/HR@cru\.org/i);
      expect(notice).toHaveTextContent(/new Salary Calculation/i);
      expectNoSpouseColumn();
    });

    it('chosen by the senior: no spouse column; $0 and the single limit; the other choices stay open', async () => {
      renderStep(step, { newStaffSpouse: chosenDelayed });

      const notice = await findDelayedNotice();
      expect(notice).toBeDefined();
      expect(notice).toHaveTextContent(/single/i);
      expect(notice).toHaveTextContent(/\$85,000/);
      expect(notice).not.toHaveTextContent(/HR@cru\.org/i);
      expectNoSpouseColumn();
      expect(screen.getByRole('radio', { name: /Full Pay/ })).toBeEnabled();
      expect(screen.getByRole('radio', { name: /Partial Pay/ })).toBeEnabled();
      expect(
        screen.getByRole('radio', { name: /Delayed Payroll/ }),
      ).toBeChecked();
    });
  });

  describe('AC7: Delayed Payroll set by HR', () => {
    it('shows Delayed Payroll as the choice and offers nothing else', async () => {
      const { findAllByText, queryByRole, queryAllByRole } = renderStep(step, {
        newStaffSpouse: forcedDelayed,
      });

      expect((await findAllByText(/Delayed Payroll/)).length).toBeGreaterThan(
        0,
      );
      expect(
        queryByRole('radio', { name: /Full Pay/ }),
      ).not.toBeInTheDocument();
      expect(
        queryByRole('radio', { name: /Partial Pay/ }),
      ).not.toBeInTheDocument();
      // If Delayed Payroll is shown as a radio, it can't be changed
      expect(
        queryAllByRole('radio', { name: /Delayed Payroll/ }).every(
          (radio) => (radio as HTMLInputElement).disabled,
        ),
      ).toBe(true);
    });

    it('saves nothing on its own', async () => {
      const onCall = jest.fn();
      renderStep(step, { onCall, newStaffSpouse: forcedDelayed });

      await findDelayedNotice();
      await new Promise((resolve) => setTimeout(resolve, 500));
      expect(onCall).not.toHaveGraphqlOperation('UpdateSalaryCalculation');
    });
  });

  describe('AC9: other spouse first', () => {
    // userOverMock: John asks for a raise over his cap while the spouse is under theirs. For an
    // ordinary spouse that asks to raise the spouse first.
    const overCap = {
      hcmUser: { currentSalary: { grossSalaryAmount: 70000 } },
    };

    it('still asks an ordinary couple to raise the spouse first (control)', async () => {
      const { findByTestId } = renderStep(step, {
        ...overCap,
        newStaffSpouse: null,
        salaryRequest: userOverMock,
      });

      expect(await findByTestId('SpouseCapFirstAlert')).toBeInTheDocument();
    });

    it('never asks to raise a new staff spouse first', async () => {
      const { findByText, queryByTestId } = renderStep(step, {
        ...overCap,
        salaryRequest: userOverMock,
      });

      await findByText(/MPD Coach/);
      expect(queryByTestId('SpouseCapFirstAlert')).not.toBeInTheDocument();
    });
  });

  describe('AC11: everyone else', () => {
    it('keeps the typed spouse salary for an ordinary couple', async () => {
      const { findByRole, queryByRole } = renderStep(step, {
        newStaffSpouse: null,
      });

      expect(
        await findByRole('textbox', { name: /Spouse requested salary/ }),
      ).toBeInTheDocument();
      expect(
        queryByRole('radio', { name: /Full Pay/ }),
      ).not.toBeInTheDocument();
    });

    it('shows no spouse for a single senior', async () => {
      const { findByRole, queryByRole } = renderStep(step, {
        newStaffSpouse: null,
        hasSpouse: false,
      });

      expect(
        await findByRole('textbox', { name: /^Requested salary/ }),
      ).toBeInTheDocument();
      expect(
        queryByRole('textbox', { name: /Spouse requested salary/ }),
      ).not.toBeInTheDocument();
    });
  });
});
