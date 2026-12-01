import React from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NewStaffQuestionnaireVariantEnum } from 'src/graphql/types.generated';
import {
  NsoMpdQuestionnaireTestWrapper,
  NsoMpdQuestionnaireTestWrapperProps,
} from '../NsoMpdQuestionnaireTestWrapper';
import { VariantQuestions } from './VariantQuestions';

const mutationSpy = jest.fn();
const question = 'How much solid monthly support has Jane raised?';

const TestComponent: React.FC<
  Pick<NsoMpdQuestionnaireTestWrapperProps, 'newStaffQuestionnaire'>
> = ({ newStaffQuestionnaire }) => (
  <NsoMpdQuestionnaireTestWrapper
    onCall={mutationSpy}
    newStaffQuestionnaire={{
      variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
      solidMonthlySupport: null,
      calculatedSolidMonthlySupport: 7000,
      ...newStaffQuestionnaire,
    }}
  >
    <VariantQuestions />
  </NsoMpdQuestionnaireTestWrapper>
);

describe('VariantQuestions solid monthly support', () => {
  it('asks after the MHA question and before the staff conference question', async () => {
    const { findByRole, getByRole, getAllByRole } = render(<TestComponent />);

    await findByRole('spinbutton', { name: question });
    const fields = getAllByRole('spinbutton');
    const position = (name: string) =>
      fields.indexOf(getByRole('spinbutton', { name }));
    expect(position(question)).toBe(
      position("What is Jane's current annual requested MHA?") + 1,
    );
    expect(
      position(
        'How much do you set aside automatically each month for biannual staff conference?',
      ),
    ).toBe(position(question) + 1);
  });

  it('is prefilled from the 14 Month Report and says so', async () => {
    const { findByRole, getByText } = render(<TestComponent />);

    expect(await findByRole('spinbutton', { name: question })).toHaveValue(
      7000,
    );
    expect(
      getByText(
        "We filled this in from your 14 Month Report: each partner's average gift over the last 12 months, up to their commitment. Change it if it's not right.",
      ),
    ).toBeInTheDocument();
  });

  it('shows the amount the staff member entered', async () => {
    const { findByRole } = render(
      <TestComponent newStaffQuestionnaire={{ solidMonthlySupport: 6500 }} />,
    );

    expect(await findByRole('spinbutton', { name: question })).toHaveValue(
      6500,
    );
  });

  it('saves a changed amount', async () => {
    const { findByRole } = render(<TestComponent />);

    const field = await findByRole('spinbutton', { name: question });
    userEvent.clear(field);
    userEvent.type(field, '6500');
    userEvent.tab();

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNewStaffQuestionnaire',
        {
          input: {
            accountListId: 'account-list-1',
            attributes: { solidMonthlySupport: 6500 },
          },
        },
      ),
    );
  });
});
