import React from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MockLinkCallHandler } from 'graphql-ergonomock/dist/apollo/MockLink';
import { VariantQuestions } from 'src/components/HrTools/NsoMpdQuestionnaire/FinancialInformation/VariantQuestions';
import { NsoMpdQuestionnaireTestWrapper } from 'src/components/HrTools/NsoMpdQuestionnaire/NsoMpdQuestionnaireTestWrapper';
import { NewStaffQuestionnaireVariantEnum } from 'src/graphql/types.generated';

const CONFERENCE_QUESTION =
  'How much does your household set aside automatically each month for biannual staff conference?';
const CONFERENCE_HELP =
  'Please enter zero if no one in your household has a monthly amount taken out of their staff account for staff conference.';
const TRANSFERS_QUESTION =
  'How much does your household transfer in giving to other staff each month from your staff accounts?';
const TRANSFERS_HELP =
  'Please enter zero if no one in your household transfers money from their staff account each month as giving to other staff.';

const TestComponent: React.FC<{
  onCall?: MockLinkCallHandler;
  spouseFirstName?: string | null;
}> = ({ onCall, spouseFirstName = 'Jane' }) => (
  <NsoMpdQuestionnaireTestWrapper
    onCall={onCall}
    newStaffQuestionnaire={{
      variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
      spouseFirstName,
    }}
  >
    <VariantQuestions />
  </NsoMpdQuestionnaireTestWrapper>
);

describe('MPDX-10438 questionnaire: household staff conference and transfers', () => {
  it('AC1: asks the staff conference question about the household', async () => {
    const { findByRole } = render(<TestComponent />);

    const field = await findByRole('spinbutton', { name: CONFERENCE_QUESTION });
    expect(field).toHaveAccessibleDescription(CONFERENCE_HELP);
    expect(field).not.toHaveAccessibleName(/Jane/);
    expect(field).not.toHaveAccessibleDescription(/Jane/);
  });

  it('AC2: asks the account transfers question about the household', async () => {
    const { findByRole } = render(<TestComponent />);

    const field = await findByRole('spinbutton', { name: TRANSFERS_QUESTION });
    expect(field).toHaveAccessibleDescription(TRANSFERS_HELP);
    expect(field).not.toHaveAccessibleName(/Jane/);
    expect(field).not.toHaveAccessibleDescription(/Jane/);
  });

  it('AC1, AC2: no longer asks either question about the spouse by name', async () => {
    const { findByRole, queryByRole } = render(<TestComponent />);

    await findByRole('spinbutton', { name: CONFERENCE_QUESTION });
    expect(
      queryByRole('spinbutton', {
        name: 'How much does Jane set aside automatically each month for biannual staff conference?',
      }),
    ).not.toBeInTheDocument();
    expect(
      queryByRole('spinbutton', {
        name: 'How much does Jane transfer in giving to other staff each month from their staff account?',
      }),
    ).not.toBeInTheDocument();
  });

  it('AC1, AC2: uses the household wording when the spouse first name is blank', async () => {
    const { findByRole, getByRole } = render(
      <TestComponent spouseFirstName={null} />,
    );

    expect(
      await findByRole('spinbutton', { name: CONFERENCE_QUESTION }),
    ).toHaveAccessibleDescription(CONFERENCE_HELP);
    expect(
      getByRole('spinbutton', { name: TRANSFERS_QUESTION }),
    ).toHaveAccessibleDescription(TRANSFERS_HELP);
  });

  it('AC3: the info box names only the salary, 403(b) and MHA questions for the spouse', async () => {
    const { findByRole, getByRole } = render(<TestComponent />);

    const alert = await findByRole('alert');
    expect(alert).toHaveTextContent(
      "Because you're married or engaged to senior staff, we need Jane's current senior staff salary and benefits. Answer the salary, 403(b) and MHA questions below for Jane.",
    );
    expect(alert).not.toHaveTextContent('Answer the questions below for Jane.');
    expect(
      getByRole('spinbutton', {
        name: "What is Jane's current requested annual salary?",
      }),
    ).toBeInTheDocument();
    expect(
      getByRole('spinbutton', {
        name: "What is Jane's 403(b) contribution percentage?",
      }),
    ).toBeInTheDocument();
    expect(
      getByRole('spinbutton', {
        name: "What is Jane's current annual requested MHA?",
      }),
    ).toBeInTheDocument();
  });

  it.each([null, ''])(
    'AC3: the info box falls back to "your spouse" when the first name is %p',
    async (spouseFirstName) => {
      const { findByRole } = render(
        <TestComponent spouseFirstName={spouseFirstName} />,
      );

      expect(await findByRole('alert')).toHaveTextContent(
        "Because you're married or engaged to senior staff, we need your spouse's current senior staff salary and benefits. Answer the salary, 403(b) and MHA questions below for your spouse.",
      );
    },
  );

  it('AC4: saves the staff conference answer to staffConferenceTransfer', async () => {
    const mutationSpy = jest.fn();
    const { findByRole } = render(<TestComponent onCall={mutationSpy} />);

    const field = await findByRole('spinbutton', { name: CONFERENCE_QUESTION });
    userEvent.clear(field);
    userEvent.type(field, '150');
    userEvent.tab();

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNewStaffQuestionnaire',
        {
          input: {
            accountListId: 'account-list-1',
            attributes: { staffConferenceTransfer: 150 },
          },
        },
      ),
    );
  });

  it('AC4: saves the account transfers answer to accountTransfers', async () => {
    const mutationSpy = jest.fn();
    const { findByRole } = render(<TestComponent onCall={mutationSpy} />);

    const field = await findByRole('spinbutton', { name: TRANSFERS_QUESTION });
    userEvent.clear(field);
    userEvent.type(field, '75');
    userEvent.tab();

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNewStaffQuestionnaire',
        {
          input: {
            accountListId: 'account-list-1',
            attributes: { accountTransfers: 75 },
          },
        },
      ),
    );
  });
});
