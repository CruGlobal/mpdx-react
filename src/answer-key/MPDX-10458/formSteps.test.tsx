import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { formatEffectiveDates } from 'src/components/HrTools/SalaryCalculator/EffectiveDateStep/useEffectiveDateOptions';
import {
  STEP,
  SalaryRequestPayOption,
  amountInputs,
  answeredRequest,
  expectContinueBlocked,
  lineRow,
  openPayStep,
  payrollDates,
  pressContinue,
  renderPage,
  rowMatching,
  savedAttributes,
  stepHeading,
  typeAmount,
} from './nsSalarySetup';

jest.setTimeout(15000);

const DELAYED_TEXT =
  "Only staff who have never been hired by Cru can choose Delayed Payroll. It means you are not fully hired yet, so you won't receive a paycheck or Cru benefits, and you must show proof of health coverage from another source.";
const DELAYED_LIMIT =
  'Only staff who have never been hired by Cru can choose Delayed Payroll.';

const payChoice = (name: string) =>
  screen.queryByRole('radio', { name: new RegExp(`^${name}`) });

const partialInputs = () => amountInputs(/partial/i);

const expectNoInputs = (container: HTMLElement) => {
  expect(within(container).queryAllByRole('textbox')).toHaveLength(0);
  expect(within(container).queryAllByRole('spinbutton')).toHaveLength(0);
  expect(within(container).queryAllByRole('combobox')).toHaveLength(0);
};

describe('MPDX-10458 step 1, Your Information', () => {
  it('AC7: single: name, location and the hired-before question, which saves and gates Continue', async () => {
    const { findByText, findByRole, server } = renderPage({
      page: 'request',
      request: {},
    });

    expect(await stepHeading(STEP.info)).toBeInTheDocument();
    expect(await findByText(/Avery Lee/)).toBeInTheDocument();
    expect(await findByText(/Philadelphia, PA/)).toBeInTheDocument();
    const question = await findByRole('radiogroup', {
      name: 'Has Cru ever hired you before, for example as an intern or part-time field staff?',
    });

    await expectContinueBlocked(STEP.info);

    userEvent.click(within(question).getByRole('radio', { name: 'No' }));
    await waitFor(() =>
      expect(savedAttributes(server)).toContainEqual(
        expect.objectContaining({ previouslyHired: false }),
      ),
    );
    await pressContinue(STEP.salary);
  });

  it('AC8: both joining: both names and the question about either spouse', async () => {
    const { findByText, findByRole } = renderPage({
      page: 'request',
      household: 'B',
      request: {},
    });

    expect(await findByText(/Avery Lee/)).toBeInTheDocument();
    expect(await findByText(/Jordan Lee/)).toBeInTheDocument();
    expect(
      await findByRole('radiogroup', {
        name: 'Has Cru ever hired you or your spouse before, for example as an intern or part-time field staff?',
      }),
    ).toBeInTheDocument();
  });
});

describe('MPDX-10458 step 1 with a senior staff spouse', () => {
  it('AC8/AC11: asks only about the joining person', async () => {
    const { findByRole } = renderPage({
      page: 'request',
      household: 'C',
      request: {},
    });

    expect(
      await findByRole('radiogroup', {
        name: 'Has Cru ever hired you before, for example as an intern or part-time field staff?',
      }),
    ).toBeInTheDocument();
  });
});

describe('MPDX-10458 step 2, Salary Calculation', () => {
  it('AC9: shows lines 1-15 and Salary Cap from the goal, read-only, with the coach note', async () => {
    const { findByText } = renderPage({
      page: 'request',
      request: answeredRequest(),
    });
    await stepHeading(STEP.info);
    await pressContinue(STEP.salary);

    expect(lineRow(1)).toHaveTextContent(/Annual Base/);
    expect(lineRow(1)).toHaveTextContent('$29,500');
    expect(lineRow(2)).toHaveTextContent(/Additional Salary/);
    expect(lineRow(2)).toHaveTextContent('1.4');
    expect(rowMatching(/Base x Individual Multiplier/)).toHaveTextContent(
      '$11,800',
    );
    expect(lineRow(3)).toHaveTextContent('$41,300');
    expect(lineRow(4)).toHaveTextContent(/Geographic Adjustment/);
    expect(rowMatching(/Philadelphia, PA/)).toHaveTextContent('$11,564');
    expect(lineRow(5)).toHaveTextContent(/Tenure/);
    expect(lineRow(6)).toHaveTextContent('$52,864');
    expect(lineRow(7)).toHaveTextContent(/Line 6 x 22%/);
    expect(lineRow(8)).toHaveTextContent('$64,494');
    expect(lineRow(9)).toHaveTextContent(/403\(b\) Contribution/);
    expect(lineRow(9)).toHaveTextContent('7%');
    expect(lineRow(10)).toHaveTextContent(/Maximum Allowable Salary/);
    expect(lineRow(10)).toHaveTextContent('$69,348');
    expect(lineRow(11)).toHaveTextContent(/Salary/);
    expect(lineRow(11)).toHaveTextContent('$42,776');
    expect(lineRow(12)).toHaveTextContent(/Line 11 x 22%/);
    expect(lineRow(13)).toHaveTextContent('$52,187');
    expect(lineRow(14)).toHaveTextContent('7%');
    expect(lineRow(15)).toHaveTextContent(/Gross Salary/);
    expect(lineRow(15)).toHaveTextContent('$56,115');
    expect(rowMatching(/Salary Cap/)).toHaveTextContent('$56,115');

    // Whole dollars only
    expect(lineRow(10)).not.toHaveTextContent('$69,348.47');
    // No approval or housing allowance rows
    expect(screen.queryByText(/approv/i)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/housing allowance|MHA/i),
    ).not.toBeInTheDocument();

    expect(
      await findByText(
        'These numbers come from your New Staff goal. If one is wrong, ask your MPD coach to change your goal.',
      ),
    ).toBeInTheDocument();
    expectNoInputs(lineRow(11).closest('table') as HTMLElement);
  });

  it('AC10: both joining: a column each; the spouse keeps both 403(b) rates', async () => {
    renderPage({ page: 'request', household: 'B', request: answeredRequest() });
    await stepHeading(STEP.info);
    await pressContinue(STEP.salary);

    expect(
      screen.getAllByRole('columnheader', { name: /Avery/ }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole('columnheader', { name: /Jordan/ }).length,
    ).toBeGreaterThan(0);
    // Avery's column comes first
    expect(lineRow(11)).toHaveTextContent(/\$42,776.*\$30,000/);
    expect(lineRow(9)).toHaveTextContent(/7%.*7%/);
    expect(lineRow(14)).toHaveTextContent(/7%.*10%/);
    expect(lineRow(15)).toHaveTextContent(/\$56,115.*\$40,667/);
  });

  it('AC11: a senior staff spouse is not shown anywhere', async () => {
    renderPage({ page: 'request', household: 'C', request: answeredRequest() });
    await stepHeading(STEP.info);
    expect(screen.queryByText(/\bSam\b/)).not.toBeInTheDocument();
    await pressContinue(STEP.salary);

    expect(screen.queryByText(/\bSam\b/)).not.toBeInTheDocument();
    expect(lineRow(11)).toHaveTextContent('$42,776');
    expect(lineRow(11).textContent?.match(/\$/g)).toHaveLength(1);
  });
});

describe('MPDX-10458 step 3, Pay While Raising Support', () => {
  it('AC12: never hired: Full, Partial and Delayed Payroll', async () => {
    await openPayStep({ request: answeredRequest({ previouslyHired: false }) });

    expect(payChoice('Full Pay')).toBeInTheDocument();
    expect(payChoice('Partial Pay')).toBeInTheDocument();
    expect(payChoice('Delayed Payroll')).toBeInTheDocument();
  });

  it('AC12: hired before: Full and Partial only, with the Delayed Payroll limit', async () => {
    await openPayStep({ request: answeredRequest({ previouslyHired: true }) });

    expect(payChoice('Full Pay')).toBeInTheDocument();
    expect(payChoice('Partial Pay')).toBeInTheDocument();
    expect(payChoice('Delayed Payroll')).not.toBeInTheDocument();
    expect(screen.getByText(DELAYED_LIMIT)).toBeInTheDocument();
  });

  it('AC13: Full Pay shows the gross to send and needs a pay start date from the payroll dates', async () => {
    const { server } = await openPayStep({ request: answeredRequest() });

    userEvent.click(payChoice('Full Pay') as HTMLElement);
    await waitFor(() =>
      expect(savedAttributes(server)).toContainEqual(
        expect.objectContaining({ payOption: SalaryRequestPayOption.Full }),
      ),
    );
    expect((await screen.findAllByText(/\$56,115/)).length).toBeGreaterThan(0);

    await expectContinueBlocked(STEP.pay);

    const [first, second] = formatEffectiveDates(payrollDates, 'en-US');
    userEvent.click(screen.getByRole('combobox', { name: /start date/i }));
    const listbox = await screen.findByRole('listbox');
    expect(
      within(listbox).getByRole('option', { name: first.label }),
    ).toBeInTheDocument();
    userEvent.click(
      within(listbox).getByRole('option', { name: second.label }),
    );
    await waitFor(() =>
      expect(savedAttributes(server)).toContainEqual(
        expect.objectContaining({ effectiveDate: second.value }),
      ),
    );
    await pressContinue(STEP.summary);
  });

  it('AC14: Partial Pay checks the amount, then shows lines 17-20 from the saved amount', async () => {
    const { server } = await openPayStep({
      request: answeredRequest({
        payOption: SalaryRequestPayOption.Partial,
        effectiveDate: payrollDates[0].startDate,
      }),
    });

    // Nothing saved yet
    expect(lineRow(17)).toHaveTextContent('—');
    expect(lineRow(18)).toHaveTextContent('—');
    expect(lineRow(20)).toHaveTextContent('—');
    expect(partialInputs()).toHaveLength(1);
    await expectContinueBlocked(STEP.pay);

    typeAmount(partialInputs()[0], '1199');
    expect(
      await screen.findByText('Partial salary must be at least $1,200'),
    ).toBeInTheDocument();
    typeAmount(partialInputs()[0], '42777');
    expect(
      await screen.findByText(
        'Partial salary cannot be more than your line 11 salary ($42,776)',
      ),
    ).toBeInTheDocument();
    const saved = savedAttributes(server).map((a) => a.partialSalary);
    expect(saved).not.toContain(1199);
    expect(saved).not.toContain(42777);
    await expectContinueBlocked(STEP.pay);

    typeAmount(partialInputs()[0], '20000');
    await waitFor(() =>
      expect(savedAttributes(server)).toContainEqual(
        expect.objectContaining({ partialSalary: 20000 }),
      ),
    );
    await waitFor(() => expect(lineRow(17)).toHaveTextContent('$4,400'));
    expect(lineRow(18)).toHaveTextContent('$24,400');
    expect(lineRow(19)).toHaveTextContent('7%');
    expect(lineRow(20)).toHaveTextContent('$26,237');
    await pressContinue(STEP.summary);
  });

  it('AC14: exactly $1,200 and exactly line 11 are allowed', async () => {
    const { server } = await openPayStep({
      request: answeredRequest({
        payOption: SalaryRequestPayOption.Partial,
        effectiveDate: payrollDates[0].startDate,
      }),
    });

    typeAmount(partialInputs()[0], '1200');
    await waitFor(() =>
      expect(savedAttributes(server)).toContainEqual(
        expect.objectContaining({ partialSalary: 1200 }),
      ),
    );
    typeAmount(partialInputs()[0], '42776');
    await waitFor(() =>
      expect(savedAttributes(server)).toContainEqual(
        expect.objectContaining({ partialSalary: 42776 }),
      ),
    );
    expect(screen.queryByText(/Partial salary (must|cannot)/)).toBeNull();
  });

  it('AC14: Partial Pay still needs a pay start date', async () => {
    await openPayStep({
      request: answeredRequest({
        payOption: SalaryRequestPayOption.Partial,
        partialSalary: 20000,
        effectiveDate: null,
      }),
    });

    expect(
      screen.getByRole('combobox', { name: /start date/i }),
    ).toBeInTheDocument();
    await expectContinueBlocked(STEP.pay);
  });

  it('AC14: the maximum is line 11 to the cent, shown with cents', async () => {
    const { server } = await openPayStep({
      averySalary: 42775.79,
      request: answeredRequest({
        payOption: SalaryRequestPayOption.Partial,
        effectiveDate: payrollDates[0].startDate,
      }),
    });

    typeAmount(partialInputs()[0], '42776');
    expect(
      await screen.findByText(
        'Partial salary cannot be more than your line 11 salary ($42,775.79)',
      ),
    ).toBeInTheDocument();
    expect(savedAttributes(server).map((a) => a.partialSalary)).not.toContain(
      42776,
    );
    typeAmount(partialInputs()[0], '42775.79');
    await waitFor(() =>
      expect(savedAttributes(server)).toContainEqual(
        expect.objectContaining({ partialSalary: 42775.79 }),
      ),
    );
  });

  it('AC15: both joining: one amount each, the spouse checked against their own line 11', async () => {
    const { server } = await openPayStep({
      household: 'B',
      request: answeredRequest({
        payOption: SalaryRequestPayOption.Partial,
        effectiveDate: payrollDates[0].startDate,
      }),
    });

    expect(partialInputs()).toHaveLength(2);
    typeAmount(partialInputs()[0], '20000');
    await waitFor(() =>
      expect(savedAttributes(server)).toContainEqual(
        expect.objectContaining({ partialSalary: 20000 }),
      ),
    );
    await expectContinueBlocked(STEP.pay);

    typeAmount(partialInputs()[1], '30001');
    expect(
      await screen.findByText(
        "Partial salary cannot be more than Jordan's line 11 salary ($30,000)",
      ),
    ).toBeInTheDocument();
    await expectContinueBlocked(STEP.pay);

    typeAmount(partialInputs()[1], '10000');
    await waitFor(() =>
      expect(savedAttributes(server)).toContainEqual(
        expect.objectContaining({ spousePartialSalary: 10000 }),
      ),
    );
    expect(lineRow(19)).toHaveTextContent(/7%.*10%/);
    await pressContinue(STEP.summary);
  });

  it('AC16: Delayed Payroll shows the text, no pay and no date, and lets them continue', async () => {
    // A date picked earlier for Full Pay
    const { server } = await openPayStep({
      request: answeredRequest({
        payOption: SalaryRequestPayOption.Full,
        effectiveDate: payrollDates[0].startDate,
      }),
    });

    userEvent.click(payChoice('Delayed Payroll') as HTMLElement);
    await waitFor(() =>
      expect(savedAttributes(server)).toContainEqual(
        expect.objectContaining({ payOption: SalaryRequestPayOption.Delayed }),
      ),
    );
    expect(await screen.findByText(DELAYED_TEXT)).toBeInTheDocument();
    // Delayed Payroll has no pay date, so a date picked earlier is cleared
    expect(server.current()?.effectiveDate ?? null).toBeNull();
    expect(
      screen.getAllByText(/No pay until you are fully hired/).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByRole('combobox', { name: /start date/i }),
    ).not.toBeInTheDocument();
    await pressContinue(STEP.summary);
  });

  it('AC17: answering Yes after Delayed Payroll clears the pay choice', async () => {
    const { server } = renderPage({
      page: 'request',
      request: answeredRequest({ payOption: SalaryRequestPayOption.Delayed }),
    });
    const question = await screen.findByRole('radiogroup', {
      name: /Has Cru ever hired you/,
    });

    userEvent.click(within(question).getByRole('radio', { name: 'Yes' }));
    await waitFor(() =>
      expect(server.current()).toMatchObject({
        previouslyHired: true,
        payOption: null,
      }),
    );
    await pressContinue(STEP.salary);
    await pressContinue(STEP.pay);

    expect(payChoice('Delayed Payroll')).not.toBeInTheDocument();
    expect(payChoice('Full Pay')).not.toBeChecked();
    expect(payChoice('Partial Pay')).not.toBeChecked();
    await expectContinueBlocked(STEP.pay);
  });
});
