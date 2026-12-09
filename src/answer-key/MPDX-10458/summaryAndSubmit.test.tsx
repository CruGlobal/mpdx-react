import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { formatEffectiveDates } from 'src/components/HrTools/SalaryCalculator/EffectiveDateStep/useEffectiveDateOptions';
import {
  STEP,
  SalaryRequestPayOption,
  SalaryRequestStatusEnum,
  callsTo,
  confirmDialog,
  openSummary,
  payrollDates,
  readyRequest,
  stepHeading,
  typeAmount,
} from './nsSalarySetup';

jest.setTimeout(15000);

const submitButton = () => screen.getByRole('button', { name: 'Submit' });

describe('MPDX-10458 step 4, Summary', () => {
  it('AC18: Full Pay: answers, date, gross per person and contact fields', async () => {
    await openSummary({ request: readyRequest() });

    const [firstDate] = formatEffectiveDates(payrollDates, 'en-US');
    expect(screen.getAllByText(/Full Pay/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(firstDate.label).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$56,115/).length).toBeGreaterThan(0);
    // The hired-before answer, shown with its question or label
    expect(
      screen.getAllByText(
        (_content, element) =>
          /hired/i.test(element?.textContent ?? '') &&
          /\bNo\b/.test(element?.textContent ?? '') &&
          ![...(element?.children ?? [])].some(
            (child) =>
              /hired/i.test(child.textContent ?? '') &&
              /\bNo\b/.test(child.textContent ?? ''),
          ),
      ).length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole('textbox', { name: /phone/i })).toHaveValue(
      '555-0101',
    );
    expect(screen.getByRole('textbox', { name: /email/i })).toHaveValue(
      'avery.lee@example.com',
    );
  });

  it('AC18: Partial Pay: the partial amount and the gross it gives', async () => {
    await openSummary({
      request: readyRequest({
        payOption: SalaryRequestPayOption.Partial,
        partialSalary: 20000,
      }),
    });

    expect(screen.getAllByText(/Partial Pay/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$20,000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$26,237/).length).toBeGreaterThan(0);
  });

  it("AC18: both joining, Partial Pay: each person's amount and gross", async () => {
    await openSummary({
      household: 'B',
      request: readyRequest({
        payOption: SalaryRequestPayOption.Partial,
        partialSalary: 20000,
        spousePartialSalary: 10000,
      }),
    });

    expect(screen.getAllByText(/\$26,237/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$13,556/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$10,000/).length).toBeGreaterThan(0);
  });

  it('AC18: Delayed Payroll: no date and no pay', async () => {
    await openSummary({
      request: readyRequest({
        payOption: SalaryRequestPayOption.Delayed,
        effectiveDate: null,
      }),
    });

    expect(screen.getAllByText(/None, Delayed Payroll/).length).toBeGreaterThan(
      0,
    );
    expect(
      screen.getAllByText(/No pay until you are fully hired/).length,
    ).toBeGreaterThan(0);
  });

  it('AC18: a blank phone number shows an error and blocks Submit', async () => {
    const { server } = await openSummary({ request: readyRequest() });

    const phone = screen.getByRole('textbox', { name: /phone/i });
    typeAmount(phone, '{selectall}{backspace}');
    await waitFor(() => expect(phone).toHaveAttribute('aria-invalid', 'true'));
    if (!(submitButton() as HTMLButtonElement).disabled) {
      userEvent.click(submitButton());
    }
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(callsTo(server, 'submitSalaryRequest')).toHaveLength(0);
  });

  it('AC18: a blank email shows an error and blocks Submit', async () => {
    const { server } = await openSummary({ request: readyRequest() });

    const email = screen.getByRole('textbox', { name: /email/i });
    typeAmount(email, '{selectall}{backspace}');
    await waitFor(() => expect(email).toHaveAttribute('aria-invalid', 'true'));
    if (!(submitButton() as HTMLButtonElement).disabled) {
      userEvent.click(submitButton());
    }
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(callsTo(server, 'submitSalaryRequest')).toHaveLength(0);
  });
});

describe('MPDX-10458 submit and receipt', () => {
  it('AC19: confirms, sends, and shows the receipt', async () => {
    const { server } = await openSummary({ request: readyRequest() });

    userEvent.click(submitButton());
    expect(
      await screen.findByText(
        'Are you ready to send your New Staff Salary Request?',
      ),
    ).toBeInTheDocument();
    // Nothing is sent before the confirmation
    expect(callsTo(server, 'submitSalaryRequest')).toHaveLength(0);
    await confirmDialog();

    await waitFor(() =>
      expect(callsTo(server, 'submitSalaryRequest')).toHaveLength(1),
    );
    expect(server.current()?.status).toBe(SalaryRequestStatusEnum.Pending);
    expect(
      await screen.findByText('Your New Staff Salary Request has been sent.'),
    ).toBeInTheDocument();
  });

  it('AC19: when sending fails, it stays on Summary with nothing lost', async () => {
    const { server } = await openSummary({
      request: readyRequest(),
      submitFails: true,
    });

    userEvent.click(submitButton());
    await confirmDialog();

    await waitFor(() =>
      expect(callsTo(server, 'submitSalaryRequest')).toHaveLength(1),
    );
    expect(await stepHeading(STEP.summary)).toBeInTheDocument();
    expect(
      screen.queryByText('Your New Staff Salary Request has been sent.'),
    ).not.toBeInTheDocument();
    expect(server.current()).toMatchObject({
      status: SalaryRequestStatusEnum.InProgress,
      payOption: SalaryRequestPayOption.Full,
    });
    expect(screen.getAllByText(/Full Pay/).length).toBeGreaterThan(0);
  });
});
