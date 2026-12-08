import React from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MockLinkCallHandler } from 'graphql-ergonomock/dist/apollo/MockLink';
import { NewStaffQuestionnaireVariantEnum } from 'src/graphql/types.generated';
import { NsoMpdQuestionnaireTestWrapper } from '../NsoMpdQuestionnaireTestWrapper';
import { VariantQuestions } from './VariantQuestions';

const mutationSpy = jest.fn();

const TestComponent: React.FC<{
  onCall?: MockLinkCallHandler;
  newStaffQuestionnaire?: React.ComponentProps<
    typeof NsoMpdQuestionnaireTestWrapper
  >['newStaffQuestionnaire'];
}> = ({ onCall, newStaffQuestionnaire }) => (
  <NsoMpdQuestionnaireTestWrapper
    onCall={onCall}
    newStaffQuestionnaire={newStaffQuestionnaire}
  >
    <VariantQuestions />
  </NsoMpdQuestionnaireTestWrapper>
);

describe('VariantQuestions', () => {
  it('renders no questions for the single or married variant', async () => {
    const { queryByRole } = render(
      <TestComponent
        onCall={mutationSpy}
        newStaffQuestionnaire={{
          variant: NewStaffQuestionnaireVariantEnum.SingleMarried,
        }}
      />,
    );

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('NewStaffQuestionnaire'),
    );

    expect(queryByRole('spinbutton')).not.toBeInTheDocument();
    expect(
      queryByRole('spinbutton', {
        name: 'How many total dependents would you like to cover by your Cru healthcare?',
      }),
    ).not.toBeInTheDocument();
    expect(
      queryByRole('spinbutton', {
        name: "What is Jane's current requested annual salary?",
      }),
    ).not.toBeInTheDocument();
  });

  describe('SOSA', () => {
    it('shows only the healthcare dependents question', async () => {
      const { findByRole, queryByRole } = render(
        <TestComponent
          newStaffQuestionnaire={{
            variant: NewStaffQuestionnaireVariantEnum.Sosa,
          }}
        />,
      );

      expect(
        await findByRole('spinbutton', {
          name: 'How many total dependents would you like to cover by your Cru healthcare?',
        }),
      ).toBeInTheDocument();
      expect(
        queryByRole('spinbutton', {
          name: "What is Jane's current requested annual salary?",
        }),
      ).not.toBeInTheDocument();
    });
  });

  describe('Spouse Senior Staff', () => {
    it('shows the spouse salary, 403(b), MHA, and account-transfer questions', async () => {
      const { findByRole, getByRole, queryByRole } = render(
        <TestComponent
          newStaffQuestionnaire={{
            variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
          }}
        />,
      );

      expect(
        await findByRole('spinbutton', {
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
      expect(
        getByRole('spinbutton', {
          name: 'How much does your household set aside automatically each month for biannual staff conference?',
        }),
      ).toBeInTheDocument();
      expect(
        getByRole('spinbutton', {
          name: 'How much does your household transfer in giving to other staff each month from your staff accounts?',
        }),
      ).toBeInTheDocument();
      expect(
        queryByRole('spinbutton', {
          name: 'How many total dependents would you like to cover by your Cru healthcare?',
        }),
      ).not.toBeInTheDocument();
    });

    it('rejects a 403(b) percentage of 100', async () => {
      const { findByRole, findByText } = render(
        <TestComponent
          onCall={mutationSpy}
          newStaffQuestionnaire={{
            variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
          }}
        />,
      );

      const field = await findByRole('spinbutton', {
        name: "What is Jane's 403(b) contribution percentage?",
      });
      userEvent.clear(field);
      userEvent.type(field, '100');
      userEvent.tab();

      expect(
        await findByText(
          '403(b) contribution percentage must be less than 100%',
        ),
      ).toBeInTheDocument();
      expect(mutationSpy).not.toHaveGraphqlOperation(
        'UpdateNewStaffQuestionnaire',
      );

      userEvent.clear(field);
      userEvent.type(field, '99.99');
      userEvent.tab();

      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation(
          'UpdateNewStaffQuestionnaire',
          {
            input: {
              accountListId: 'account-list-1',
              attributes: { spouseContribution403bPercentage: 99.99 },
            },
          },
        ),
      );
    });

    it('explains the spouse requested salary and where to find it', async () => {
      const { findByRole, getByRole } = render(
        <TestComponent
          newStaffQuestionnaire={{
            variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
          }}
        />,
      );

      const salary = await findByRole('spinbutton', {
        name: "What is Jane's current requested annual salary?",
      });
      const helper = document.getElementById(
        salary.getAttribute('aria-describedby') ?? '',
      );
      expect(helper).toHaveTextContent(
        "Requested salary is the same as net salary or take-home pay. You can find Jane's requested annual salary on their pay stubs. Round to the nearest dollar.",
      );
      const link = getByRole('link', { name: 'pay stubs' });
      expect(link).toHaveAttribute(
        'href',
        'https://staffweb.workvivo.us/spaces/115360/pages/home--8',
      );
      expect(link).toHaveAttribute('target', '_blank');
    });

    it('explains that the spouse is already senior staff', async () => {
      const { findByText, getByText } = render(
        <TestComponent
          newStaffQuestionnaire={{
            variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
          }}
        />,
      );

      expect(
        await findByText('Jane is already senior staff'),
      ).toBeInTheDocument();
      expect(
        getByText(
          "Because you're married or engaged to senior staff, we need Jane's current senior staff salary and benefits. Answer the salary, 403(b) and MHA questions below for Jane.",
        ),
      ).toBeInTheDocument();
    });

    it('asks the MHA question about the spouse and the conference and transfer questions about the household', async () => {
      const { findByRole, getByRole } = render(
        <TestComponent
          newStaffQuestionnaire={{
            variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
          }}
        />,
      );

      expect(
        await findByRole('spinbutton', {
          name: "What is Jane's current annual requested MHA?",
        }),
      ).toHaveAccessibleDescription(
        'Please enter zero if Jane has not requested MHA.',
      );
      expect(
        getByRole('spinbutton', {
          name: 'How much does your household set aside automatically each month for biannual staff conference?',
        }),
      ).toHaveAccessibleDescription(
        'Please enter zero if no one in your household has a monthly amount taken out of their staff account for staff conference.',
      );
      expect(
        getByRole('spinbutton', {
          name: 'How much does your household transfer in giving to other staff each month from your staff accounts?',
        }),
      ).toHaveAccessibleDescription(
        'Please enter zero if no one in your household transfers money from their staff account each month as giving to other staff.',
      );
    });

    it("interpolates the spouse's first name into the questions", async () => {
      const { findByRole } = render(
        <TestComponent
          newStaffQuestionnaire={{
            variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
            spouseFirstName: 'Maria',
          }}
        />,
      );

      expect(
        await findByRole('spinbutton', {
          name: "What is Maria's current requested annual salary?",
        }),
      ).toBeInTheDocument();
    });

    it('falls back to "your spouse" when the spouse first name is missing', async () => {
      const { findByRole, getByRole, getByText } = render(
        <TestComponent
          newStaffQuestionnaire={{
            variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
            spouseFirstName: null,
          }}
        />,
      );

      expect(
        await findByRole('spinbutton', {
          name: "What is your spouse's current requested annual salary?",
        }),
      ).toBeInTheDocument();
      expect(
        getByRole('spinbutton', {
          name: "What is your spouse's current annual requested MHA?",
        }),
      ).toBeInTheDocument();
      expect(
        getByText(
          "Because you're married or engaged to senior staff, we need your spouse's current senior staff salary and benefits. Answer the salary, 403(b) and MHA questions below for your spouse.",
        ),
      ).toBeInTheDocument();
    });

    it('titles the box "Your spouse" when the spouse first name is missing', async () => {
      const { findByText } = render(
        <TestComponent
          newStaffQuestionnaire={{
            variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
            spouseFirstName: null,
          }}
        />,
      );

      expect(
        await findByText('Your spouse is already senior staff'),
      ).toBeInTheDocument();
    });
  });
});
