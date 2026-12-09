import { waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SalaryRequestFormType } from 'src/graphql/types.generated';
import {
  STEP,
  SalaryRequestPayOption,
  SalaryRequestStatusEnum,
  callsTo,
  confirmDialog,
  renderPage,
  stepHeading,
} from './nsSalarySetup';

jest.setTimeout(15000);

const INTRO =
  'Fill out this form to choose how you are paid while you raise support. Your salary comes from your New Staff goal.';
const NO_STAFF_ACCOUNT =
  'Your staff account is not set up yet, so this request cannot be sent. Please email HR@cru.org.';
const GOAL_NOT_SENT = 'Your New Staff goal has not been sent to you yet.';

describe('MPDX-10458 landing page', () => {
  it('AC2: offers Start, which creates a new staff request and opens step 1', async () => {
    const { findByText, findByRole, server, push } = renderPage({
      page: 'landing',
    });

    expect(await findByText(INTRO)).toBeInTheDocument();
    userEvent.click(
      await findByRole('button', { name: 'Start Salary Request' }),
    );

    await waitFor(() =>
      expect(callsTo(server, 'createSalaryRequest')).toHaveLength(1),
    );
    expect(callsTo(server, 'createSalaryRequest')[0].variables).toMatchObject({
      input: { requestType: SalaryRequestFormType.NewStaff },
    });
    expect(server.current()?.requestType).toBe(SalaryRequestFormType.NewStaff);
    // Opens the new request in the form
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        expect.stringContaining('nsSalaryCalculator/ns-request-1'),
      ),
    );
  });

  it('AC3: with no staff account, explains why and offers no Start', async () => {
    const { findByText, queryByRole } = renderPage({
      page: 'landing',
      staffAccountId: null,
    });

    expect(await findByText(NO_STAFF_ACCOUNT)).toBeInTheDocument();
    expect(
      queryByRole('button', { name: 'Start Salary Request' }),
    ).not.toBeInTheDocument();
  });

  it('AC4: with the New Staff goal not sent, explains why and offers no Start', async () => {
    const { findByText, queryByRole } = renderPage({
      page: 'landing',
      goalSent: false,
    });

    expect(await findByText(GOAL_NOT_SENT)).toBeInTheDocument();
    expect(
      queryByRole('button', { name: 'Start Salary Request' }),
    ).not.toBeInTheDocument();
  });

  it('AC5: shows the API refusal on the landing and does not open the form', async () => {
    const refusal = 'Your New Staff goal has not been sent to you yet';
    const { findByRole, findByText, push } = renderPage({
      page: 'landing',
      createRefusal: refusal,
    });

    userEvent.click(
      await findByRole('button', { name: 'Start Salary Request' }),
    );

    expect(await findByText(new RegExp(refusal))).toBeInTheDocument();
    expect(push).not.toHaveBeenCalledWith(
      expect.stringContaining('nsSalaryCalculator/'),
    );
  });

  it('AC6: a draft offers Continue, which opens the draft', async () => {
    const { findByRole, queryByRole, push } = renderPage({
      page: 'landing',
      request: {},
    });

    userEvent.click(
      await findByRole('button', { name: 'Continue Salary Request' }),
    );
    expect(
      queryByRole('button', { name: 'Start Salary Request' }),
    ).not.toBeInTheDocument();
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        expect.stringContaining('nsSalaryCalculator/ns-request-1'),
      ),
    );
  });

  it('AC6: a draft can be deleted after a confirmation, then Start is back', async () => {
    const { findByRole, server } = renderPage({
      page: 'landing',
      request: {},
    });

    await findByRole('button', { name: 'Continue Salary Request' });
    userEvent.click(await findByRole('button', { name: /delete/i }));
    // Nothing is deleted before the confirmation
    expect(callsTo(server, 'deleteSalaryRequest')).toHaveLength(0);
    await confirmDialog();

    await waitFor(() =>
      expect(callsTo(server, 'deleteSalaryRequest')).toHaveLength(1),
    );
    expect(
      await findByRole('button', { name: 'Start Salary Request' }),
    ).toBeInTheDocument();
  });

  it.each([
    [SalaryRequestStatusEnum.Pending, 'Pending'],
    [SalaryRequestStatusEnum.Approved, 'Approved'],
  ])(
    'AC20: a sent request (%s) shows its status, date and pay choice with View and Print, and no Start or Delete',
    async (status, label) => {
      const { findByText, findByRole, queryByRole, findAllByText } = renderPage(
        {
          page: 'landing',
          request: {
            status,
            previouslyHired: false,
            payOption: SalaryRequestPayOption.Partial,
            partialSalary: 20000,
            effectiveDate: '2027-01-01',
            submittedAt: '2026-12-09T16:00:00Z',
          },
        },
      );

      expect(
        await findByText(new RegExp(`\\b${label}\\b`)),
      ).toBeInTheDocument();
      expect(
        (await findAllByText(/Dec(ember)? 9, 2026|12\/9\/2026/)).length,
      ).toBeGreaterThan(0);
      expect((await findAllByText(/Partial Pay/)).length).toBeGreaterThan(0);
      expect(
        await findByRole('link', { name: /view/i }).catch(() =>
          findByRole('button', { name: /view/i }),
        ),
      ).toBeInTheDocument();
      expect(
        await findByRole('link', { name: /print/i }).catch(() =>
          findByRole('button', { name: /print/i }),
        ),
      ).toBeInTheDocument();
      expect(
        queryByRole('button', { name: 'Start Salary Request' }),
      ).not.toBeInTheDocument();
      expect(
        queryByRole('button', { name: /delete/i }),
      ).not.toBeInTheDocument();
      expect(queryByRole('button', { name: /^edit/i })).not.toBeInTheDocument();
    },
  );

  it('AC20: Action Required also offers Edit, which reopens the form', async () => {
    const { findByText, findByRole, queryByRole, push } = renderPage({
      page: 'landing',
      request: {
        status: SalaryRequestStatusEnum.ActionRequired,
        previouslyHired: false,
        payOption: SalaryRequestPayOption.Full,
        effectiveDate: '2027-01-01',
        submittedAt: '2026-12-09T16:00:00Z',
      },
    });

    expect(await findByText(/Action Required/)).toBeInTheDocument();
    expect(queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
    const edit = await findByRole('link', { name: /^edit/i }).catch(() =>
      findByRole('button', { name: /^edit/i }),
    );
    userEvent.click(edit);
    await waitFor(() => {
      const href = edit.getAttribute('href') ?? '';
      const pushed = push.mock.calls.flat().join(' ');
      expect(`${href} ${pushed}`).toMatch(/nsSalaryCalculator\/ns-request-1/);
    });
  });

  it('AC21: View opens the request read-only', async () => {
    const { findByRole } = renderPage({
      page: 'request',
      viewMode: true,
      request: {
        status: SalaryRequestStatusEnum.Pending,
        previouslyHired: false,
        payOption: SalaryRequestPayOption.Full,
        effectiveDate: '2027-01-01',
        submittedAt: '2026-12-09T16:00:00Z',
      },
    });

    const summary = await stepHeading(STEP.summary);
    expect(summary).toBeInTheDocument();
    const main = summary.closest('main') ?? document.body;
    expect(within(main).queryAllByRole('textbox')).toHaveLength(0);
    expect(within(main).queryAllByRole('radio')).toHaveLength(0);
    expect(within(main).queryByRole('button', { name: 'Submit' })).toBeNull();
    expect(await findByRole('heading', { name: STEP.summary })).toBeVisible();
  });
});
