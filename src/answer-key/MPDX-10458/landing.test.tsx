import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SalaryRequestFormType } from 'src/graphql/types.generated';
import {
  STEP,
  SalaryRequestPayOption,
  SalaryRequestStatusEnum,
  callsTo,
  confirmDialog,
  findLinkOrButton,
  navigatedTo,
  renderPage,
  stepHeading,
} from './nsSalarySetup';

jest.setTimeout(15000);

const INTRO =
  'Fill out this form to choose how you are paid while you raise support. Your salary comes from your New Staff goal.';
const NO_STAFF_ACCOUNT =
  'Your staff account is not set up yet, so this request cannot be sent. Please email HR@cru.org.';
const GOAL_NOT_SENT = 'Your New Staff goal has not been sent to you yet.';
const OPENS_REQUEST = /nsSalaryCalculator\/ns-request-1/;

const queryLinkOrButton = (name: RegExp | string) => [
  ...screen.queryAllByRole('link', { name }),
  ...screen.queryAllByRole('button', { name }),
];

const sentRequest = {
  previouslyHired: false,
  payOption: SalaryRequestPayOption.Partial,
  partialSalary: 20000,
  effectiveDate: '2027-01-01',
  submittedAt: '2026-12-09T16:00:00Z',
};

describe('MPDX-10458 landing page', () => {
  it('AC2: offers Start, which creates a new staff request and opens step 1', async () => {
    const { findByText, server, push } = renderPage({ page: 'landing' });

    expect(await findByText(INTRO)).toBeInTheDocument();
    userEvent.click(await findLinkOrButton('Start Salary Request'));

    await waitFor(() =>
      expect(callsTo(server, 'createSalaryRequest')).toHaveLength(1),
    );
    // Created as a new staff request, whether the type is a variable or written in the document
    expect(server.current()?.requestType).toBe(SalaryRequestFormType.NewStaff);
    await waitFor(() =>
      expect(navigatedTo(push).join(' ')).toMatch(OPENS_REQUEST),
    );
  });

  it('AC3: with no staff account, explains why and offers no Start', async () => {
    const { findByText } = renderPage({
      page: 'landing',
      staffAccountId: null,
    });

    expect(await findByText(NO_STAFF_ACCOUNT)).toBeInTheDocument();
    expect(queryLinkOrButton('Start Salary Request')).toHaveLength(0);
  });

  it('AC4: with the New Staff goal not sent, explains why and offers no Start', async () => {
    const { findByText } = renderPage({ page: 'landing', goalSent: false });

    expect(await findByText(GOAL_NOT_SENT)).toBeInTheDocument();
    expect(queryLinkOrButton('Start Salary Request')).toHaveLength(0);
  });

  it('AC5: shows the API refusal on the landing and does not open the form', async () => {
    const refusal = 'Your New Staff goal has not been sent to you yet';
    const { findByText, push } = renderPage({
      page: 'landing',
      createRefusal: refusal,
    });

    userEvent.click(await findLinkOrButton('Start Salary Request'));

    // On the page itself, not only in a passing snackbar
    const message = await findByText(new RegExp(refusal));
    expect(message.closest('[class*="notistack"], #notistack-snackbar')).toBe(
      null,
    );
    expect(navigatedTo(push).join(' ')).not.toMatch(/nsSalaryCalculator\//);
  });

  it('AC6: a draft offers Continue, which opens the draft', async () => {
    const { push } = renderPage({ page: 'landing', request: {} });

    const continueDraft = await findLinkOrButton('Continue Salary Request');
    expect(queryLinkOrButton('Start Salary Request')).toHaveLength(0);
    userEvent.click(continueDraft);
    await waitFor(() =>
      expect(navigatedTo(push, continueDraft).join(' ')).toMatch(OPENS_REQUEST),
    );
  });

  it('AC6: a draft can be deleted after a confirmation, then Start is back', async () => {
    const { server } = renderPage({ page: 'landing', request: {} });

    await findLinkOrButton('Continue Salary Request');
    userEvent.click(await findLinkOrButton(/delete/i));
    // Nothing is deleted before the confirmation
    expect(callsTo(server, 'deleteSalaryRequest')).toHaveLength(0);
    await confirmDialog();

    await waitFor(() =>
      expect(callsTo(server, 'deleteSalaryRequest')).toHaveLength(1),
    );
    expect(await findLinkOrButton('Start Salary Request')).toBeInTheDocument();
  });

  it.each([
    [SalaryRequestStatusEnum.Pending, 'Pending'],
    [SalaryRequestStatusEnum.Approved, 'Approved'],
  ])(
    'AC20: a sent request (%s) shows its status, sent date and pay choice with View and Print, and no Start or Delete',
    async (status, label) => {
      const { findAllByText } = renderPage({
        page: 'landing',
        request: { ...sentRequest, status },
      });

      expect(
        (await findAllByText(new RegExp(`\\b${label}\\b`))).length,
      ).toBeGreaterThan(0);
      // The sent date (Dec 9), not the last-updated date (Dec 2)
      expect(
        (await findAllByText(/Dec(ember)? 9, 2026|12\/9\/2026/)).length,
      ).toBeGreaterThan(0);
      expect(screen.queryByText(/Dec(ember)? 2, 2026|12\/2\/2026/)).toBeNull();
      expect((await findAllByText(/Partial Pay/)).length).toBeGreaterThan(0);

      const view = await findLinkOrButton(/view/i);
      const print = await findLinkOrButton(/print/i);
      expect(view.getAttribute('href') ?? '').toMatch(/mode=view/);
      expect(print.getAttribute('href') ?? '').toMatch(/print=true/);

      expect(queryLinkOrButton('Start Salary Request')).toHaveLength(0);
      expect(queryLinkOrButton(/delete/i)).toHaveLength(0);
      expect(queryLinkOrButton(/^edit/i)).toHaveLength(0);
    },
  );

  it('AC20: Action Required also offers Edit, which reopens the form', async () => {
    const { findAllByText, push } = renderPage({
      page: 'landing',
      request: {
        ...sentRequest,
        status: SalaryRequestStatusEnum.ActionRequired,
      },
    });

    expect((await findAllByText(/Action Required/)).length).toBeGreaterThan(0);
    expect(queryLinkOrButton(/delete/i)).toHaveLength(0);
    const edit = await findLinkOrButton(/^edit/i);
    userEvent.click(edit);
    await waitFor(() =>
      expect(navigatedTo(push, edit).join(' ')).toMatch(OPENS_REQUEST),
    );
    expect(navigatedTo(push, edit).join(' ')).not.toMatch(/mode=view/);
  });

  it('a senior staff request on record counts as no new staff request', async () => {
    const { findByText } = renderPage({
      page: 'landing',
      request: {
        ...sentRequest,
        requestType: SalaryRequestFormType.Senior,
        status: SalaryRequestStatusEnum.Pending,
      },
    });

    expect(await findByText(INTRO)).toBeInTheDocument();
    expect(await findLinkOrButton('Start Salary Request')).toBeInTheDocument();
  });

  it('a senior staff request does not open in the new staff form', async () => {
    renderPage({
      page: 'request',
      request: { requestType: SalaryRequestFormType.Senior },
    });

    // Give the page time to load, then the form must not be there
    await new Promise((resolve) => setTimeout(resolve, 1000));
    expect(
      screen.queryByRole('heading', { name: STEP.info }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
  });

  it('AC21: View opens the request read-only', async () => {
    renderPage({
      page: 'request',
      viewMode: true,
      request: {
        ...sentRequest,
        payOption: SalaryRequestPayOption.Full,
        partialSalary: null,
        status: SalaryRequestStatusEnum.Pending,
      },
    });

    const summary = await stepHeading(STEP.summary);
    const main = summary.closest('main') ?? document.body;
    for (const role of ['textbox', 'spinbutton', 'combobox', 'radio']) {
      expect(within(main).queryAllByRole(role)).toHaveLength(0);
    }
    expect(within(main).queryByRole('button', { name: 'Submit' })).toBeNull();
  });
});
