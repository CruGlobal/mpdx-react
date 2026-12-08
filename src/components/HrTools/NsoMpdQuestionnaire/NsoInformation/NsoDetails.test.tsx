import React from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NewStaffQuestionnaireNsoHousingEnum } from 'src/graphql/types.generated';
import {
  NsoMpdQuestionnaireTestWrapper,
  NsoMpdQuestionnaireTestWrapperProps,
} from '../NsoMpdQuestionnaireTestWrapper';
import { NsoDetails } from './NsoDetails';

const mutationSpy = jest.fn();

const CHILDCARE_QUESTION =
  'If you are a parent with children in Childcare, please enter how many.';

const TestComponent: React.FC<
  Pick<NsoMpdQuestionnaireTestWrapperProps, 'onCall' | 'newStaffQuestionnaire'>
> = ({ onCall, newStaffQuestionnaire }) => (
  <NsoMpdQuestionnaireTestWrapper
    onCall={onCall}
    newStaffQuestionnaire={newStaffQuestionnaire}
  >
    <NsoDetails />
  </NsoMpdQuestionnaireTestWrapper>
);

describe('NsoDetails', () => {
  it('renders the housing question with all options', () => {
    const { getByRole } = render(<TestComponent />);

    expect(
      getByRole('radiogroup', {
        name: 'Which of the following describes your NSO housing?',
      }),
    ).toBeInTheDocument();
    expect(
      getByRole('radio', { name: 'Single in hotel/dorm room' }),
    ).toBeInTheDocument();
    expect(
      getByRole('radio', { name: 'Sharing 2 in hotel/suite dorm room' }),
    ).toBeInTheDocument();
    expect(
      getByRole('radio', {
        name: 'Married couple without children in hotel/suite dorm room',
      }),
    ).toBeInTheDocument();
    expect(
      getByRole('radio', {
        name: 'Family with children in hotel/suite dorm room',
      }),
    ).toBeInTheDocument();
    expect(
      getByRole('radio', { name: 'Virtual / Local / Commuting' }),
    ).toBeInTheDocument();
  });

  it.each([
    ['Single in hotel/dorm room', 'You have no roommate and no suitemates.'],
    [
      'Sharing 2 in hotel/suite dorm room',
      'You have a roommate, or your own bedroom in a shared suite.',
    ],
    [
      'Married couple without children in hotel/suite dorm room',
      "You're staying together as a couple or family.",
    ],
    [
      'Family with children in hotel/suite dorm room',
      "You're staying together as a couple or family.",
    ],
    [
      'Virtual / Local / Commuting',
      "You're attending virtually or commuting daily and not using NSO housing.",
    ],
  ])(
    'explains the "%s" housing option under its label',
    (label, description) => {
      const { getByRole } = render(<TestComponent />);

      const descriptionId = getByRole('radio', { name: label }).getAttribute(
        'aria-describedby',
      );
      expect(document.getElementById(descriptionId ?? '')).toHaveTextContent(
        description,
      );
    },
  );

  it('saves the housing enum constant', async () => {
    const { getByRole } = render(<TestComponent onCall={mutationSpy} />);

    userEvent.click(
      getByRole('radio', {
        name: 'Family with children in hotel/suite dorm room',
      }),
    );

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNewStaffQuestionnaire',
        {
          input: {
            accountListId: 'account-list-1',
            attributes: { nsoHousing: 'FAMILY_ROOM' },
          },
        },
      ),
    );
  });

  it('saves the childcare count as a number', async () => {
    const { findByRole } = render(
      <TestComponent
        onCall={mutationSpy}
        newStaffQuestionnaire={{ childcareChildrenCount: null }}
      />,
    );

    userEvent.type(
      await findByRole('spinbutton', { name: CHILDCARE_QUESTION }),
      '3',
    );
    userEvent.tab();

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNewStaffQuestionnaire',
        {
          input: {
            accountListId: 'account-list-1',
            attributes: { childcareChildrenCount: 3 },
          },
        },
      ),
    );
  });

  it('renders the sessions question with both options', () => {
    const { getByRole } = render(<TestComponent />);

    expect(
      getByRole('radiogroup', {
        name: 'Which describes the sessions you are attending?',
      }),
    ).toBeInTheDocument();
    expect(getByRole('radio', { name: 'IBS and NSO' })).toBeInTheDocument();
    expect(getByRole('radio', { name: 'NSO' })).toBeInTheDocument();
  });

  it('renders the special needs support and childcare fields', async () => {
    const { getByRole, findByRole } = render(<TestComponent />);

    expect(
      await findByRole('spinbutton', { name: CHILDCARE_QUESTION }),
    ).toBeInTheDocument();
    expect(
      getByRole('spinbutton', {
        name: 'How much special needs support have you already received for NSO?',
      }),
    ).toBeInTheDocument();
  });

  it('shows the required error on a numeric field once it is touched', () => {
    const { getByRole, getByText } = render(<TestComponent />);

    getByRole('spinbutton', {
      name: 'How much special needs support have you already received for NSO?',
    }).focus();
    userEvent.tab();

    expect(
      getByText('Please enter an amount, or 0 if you have none.'),
    ).toBeInTheDocument();
  });

  it('accepts 0 in the numeric fields', async () => {
    const { getByRole, findByRole, queryByText } = render(<TestComponent />);

    userEvent.type(
      await findByRole('spinbutton', { name: CHILDCARE_QUESTION }),
      '0',
    );
    userEvent.type(
      getByRole('spinbutton', {
        name: 'How much special needs support have you already received for NSO?',
      }),
      '0',
    );

    expect(
      queryByText('Please enter an amount, or 0 if you have none.'),
    ).not.toBeInTheDocument();
    expect(
      queryByText('Please enter a number, or 0 if you have none.'),
    ).not.toBeInTheDocument();
  });

  it('shows a currency adornment on the special needs support amount', () => {
    const { getByText } = render(<TestComponent />);

    expect(getByText('$')).toBeInTheDocument();
  });

  it.each([
    [false, 'hides'],
    [true, 'shows'],
  ])(
    'with childcare offered %s, %s the childcare question',
    async (childcareOffered) => {
      const { getByRole, queryByRole } = render(
        <TestComponent
          newStaffQuestionnaire={{
            nsoHousing: NewStaffQuestionnaireNsoHousingEnum.FamilyRoom,
            childcareOffered,
          }}
        />,
      );

      // The saved housing answer shows once the questionnaire has loaded
      await waitFor(() =>
        expect(
          getByRole('radio', {
            name: 'Family with children in hotel/suite dorm room',
          }),
        ).toBeChecked(),
      );
      expect(
        Boolean(queryByRole('spinbutton', { name: CHILDCARE_QUESTION })),
      ).toBe(childcareOffered);
      expect(
        getByRole('spinbutton', {
          name: 'How much special needs support have you already received for NSO?',
        }),
      ).toBeInTheDocument();
    },
  );
});
