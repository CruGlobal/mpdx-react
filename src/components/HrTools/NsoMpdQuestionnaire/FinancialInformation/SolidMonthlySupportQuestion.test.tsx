import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { NewStaffQuestionnaireVariantEnum } from 'src/graphql/types.generated';
import {
  NsoMpdQuestionnaireTestWrapper,
  NsoMpdQuestionnaireTestWrapperProps,
} from '../NsoMpdQuestionnaireTestWrapper';
import { useNsoMpdQuestionnaire } from '../Shared/NsoMpdQuestionnaireContext';
import { VariantQuestions } from './VariantQuestions';

const mutationSpy = jest.fn();
const question = 'How much solid monthly support has Jane raised?';
const prefillHelp =
  "We filled this in from your 14 Month Report: each partner's average gift over the last 12 months, up to their commitment. Change it if it's not right.";
const neutralHelp =
  "Each partner's average monthly gift over the last 12 months, up to their commitment.";

// Like the questionnaire page, show the questions only once loading is done
const LoadedVariantQuestions: React.FC = () => {
  const { loading } = useNsoMpdQuestionnaire();
  return loading ? null : <VariantQuestions />;
};

const TestComponent: React.FC<
  Pick<
    NsoMpdQuestionnaireTestWrapperProps,
    'newStaffQuestionnaire' | 'calculatedSolidMonthlySupport'
  >
> = ({ newStaffQuestionnaire, calculatedSolidMonthlySupport = 7000 }) => (
  <NsoMpdQuestionnaireTestWrapper
    onCall={mutationSpy}
    calculatedSolidMonthlySupport={calculatedSolidMonthlySupport}
    newStaffQuestionnaire={{
      variant: NewStaffQuestionnaireVariantEnum.SpouseSeniorStaff,
      solidMonthlySupport: null,
      ...newStaffQuestionnaire,
    }}
  >
    <LoadedVariantQuestions />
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

  // The form waits for the report, so the field never changes under someone typing in it
  it('is prefilled from the 14 Month Report as soon as it shows and says so', async () => {
    const { findByRole, getByText } = render(<TestComponent />);

    expect(await findByRole('spinbutton', { name: question })).toHaveValue(
      7000,
    );
    expect(getByText(prefillHelp)).toBeInTheDocument();
  });

  it('shows the amount the staff member entered without the prefill note', async () => {
    const { findByRole, getByText, queryByText } = render(
      <TestComponent newStaffQuestionnaire={{ solidMonthlySupport: 6500 }} />,
    );

    expect(await findByRole('spinbutton', { name: question })).toHaveValue(
      6500,
    );
    expect(getByText(neutralHelp)).toBeInTheDocument();
    expect(queryByText(prefillHelp)).not.toBeInTheDocument();
  });

  it('leaves the field blank without the prefill note when there is no calculated amount', async () => {
    const { findByRole, getByText, queryByText } = render(
      <TestComponent calculatedSolidMonthlySupport={null} />,
    );

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'CalculatedSolidMonthlySupport',
      ),
    );
    expect(await findByRole('spinbutton', { name: question })).toHaveValue(
      null,
    );
    expect(getByText(neutralHelp)).toBeInTheDocument();
    expect(queryByText(prefillHelp)).not.toBeInTheDocument();
  });

  it('still loads the questionnaire when the 14 Month Report fails', async () => {
    const { findByRole, getByText } = render(
      <TestComponent
        calculatedSolidMonthlySupport={
          new GraphQLError('14 Month Report timed out')
        }
      />,
    );

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'CalculatedSolidMonthlySupport',
      ),
    );
    expect(await findByRole('spinbutton', { name: question })).toHaveValue(
      null,
    );
    expect(
      getByText("What is Jane's current annual requested MHA?"),
    ).toBeInTheDocument();
    expect(getByText(neutralHelp)).toBeInTheDocument();
  });

  it('shows the saved answer, not the report, on a locked questionnaire', async () => {
    const { findByRole } = render(
      <TestComponent newStaffQuestionnaire={{ locked: true }} />,
    );

    const field = await findByRole('spinbutton', { name: question });
    expect(field).toBeDisabled();
    expect(field).toHaveValue(null);
    expect(mutationSpy).not.toHaveGraphqlOperation(
      'CalculatedSolidMonthlySupport',
    );
  });

  it('does not save the prefilled amount when tabbing through it', async () => {
    const { findByRole } = render(<TestComponent />);

    const field = await findByRole('spinbutton', { name: question });
    await waitFor(() => expect(field).toHaveValue(7000));
    userEvent.click(field);
    userEvent.tab();
    await act(async () => {});

    expect(field).toHaveValue(7000);
    expect(mutationSpy).not.toHaveGraphqlOperation(
      'UpdateNewStaffQuestionnaire',
    );
  });

  it('saves a changed amount', async () => {
    const { findByRole } = render(<TestComponent />);

    const field = await findByRole('spinbutton', { name: question });
    await waitFor(() => expect(field).toHaveValue(7000));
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
