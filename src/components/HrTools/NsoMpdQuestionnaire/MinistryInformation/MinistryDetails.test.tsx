import React from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MockLinkCallHandler } from 'graphql-ergonomock/dist/apollo/MockLink';
import { NsoMpdQuestionnaireTestWrapper } from '../NsoMpdQuestionnaireTestWrapper';
import { MinistryDetails } from './MinistryDetails';

type WrapperProps = React.ComponentProps<typeof NsoMpdQuestionnaireTestWrapper>;

const TestComponent: React.FC<{
  onCall?: MockLinkCallHandler;
  newStaffQuestionnaire?: WrapperProps['newStaffQuestionnaire'];
  ministries?: WrapperProps['ministries'];
}> = ({ onCall, newStaffQuestionnaire, ministries }) => (
  <NsoMpdQuestionnaireTestWrapper
    onCall={onCall}
    newStaffQuestionnaire={newStaffQuestionnaire}
    ministries={ministries}
  >
    <MinistryDetails />
  </NsoMpdQuestionnaireTestWrapper>
);

describe('MinistryDetails', () => {
  it('renders the four questions', async () => {
    const { getByRole, findByRole } = render(<TestComponent />);

    expect(
      getByRole('combobox', {
        name: 'What ministry are you expecting to serve with?',
      }),
    ).toBeInTheDocument();
    expect(
      getByRole('textbox', {
        name: 'What city is your expected ministry assignment in?',
      }),
    ).toBeInTheDocument();
    expect(
      await findByRole('combobox', {
        name: 'Is your ministry assignment location within 50 miles of one of these cities?',
      }),
    ).toBeInTheDocument();
    expect(
      getByRole('radiogroup', {
        name: 'What type of assignment are you expecting?',
      }),
    ).toBeInTheDocument();
  });

  it('tells staff without a final placement to answer with their best guess', () => {
    const { getByText } = render(<TestComponent />);

    expect(
      getByText("No final placement yet? That's okay."),
    ).toBeInTheDocument();
    expect(
      getByText(
        'Answer with your requested assignment as your best guess. We will get your final placements shortly before the MPD training and you can update it at that time.',
      ),
    ).toBeInTheDocument();
  });

  it.each([
    ['locked', { locked: true }],
    ['submitted', { completed: true }],
  ])(
    'hides the best-guess box when the questionnaire is %s',
    async (_, newStaffQuestionnaire) => {
      const { getByRole, queryByText } = render(
        <TestComponent newStaffQuestionnaire={newStaffQuestionnaire} />,
      );

      const location = getByRole('textbox', {
        name: 'What city is your expected ministry assignment in?',
      });
      await waitFor(() => expect(location).toBeDisabled());
      expect(
        queryByText("No final placement yet? That's okay."),
      ).not.toBeInTheDocument();
    },
  );

  it('marks the location field as required', () => {
    const { getByRole } = render(<TestComponent />);

    expect(
      getByRole('textbox', {
        name: 'What city is your expected ministry assignment in?',
      }),
    ).toBeRequired();
  });

  it('offers the flattened OneApp ministry options', async () => {
    const { getByRole, findByRole, queryByRole } = render(<TestComponent />);

    const ministryCombobox = getByRole('combobox', {
      name: 'What ministry are you expecting to serve with?',
    });
    await waitFor(() =>
      expect(ministryCombobox).not.toHaveAttribute('aria-disabled', 'true'),
    );
    userEvent.click(ministryCombobox);

    // Sub-ministry surfaced by expanding the "Campus Ministry" root
    expect(
      await findByRole('option', { name: 'University' }),
    ).toBeInTheDocument();
    // Non-expanded root shown as-is
    expect(
      getByRole('option', { name: 'Athletes in Action' }),
    ).toBeInTheDocument();
    // Expandable root itself is never an option
    expect(
      queryByRole('option', { name: 'Campus Ministry' }),
    ).not.toBeInTheDocument();
  });

  it("shows Campus Ministry's Field and Office with their long labels but saves the OneApp name", async () => {
    const mutationSpy = jest.fn();
    const { getByRole, findByRole } = render(
      <TestComponent
        onCall={mutationSpy}
        ministries={[
          {
            name: 'Campus Ministry',
            children: [{ name: 'Field' }, { name: 'Office' }],
          },
        ]}
      />,
    );

    const ministryCombobox = getByRole('combobox', {
      name: 'What ministry are you expecting to serve with?',
    });
    await waitFor(() =>
      expect(ministryCombobox).not.toHaveAttribute('aria-disabled', 'true'),
    );
    userEvent.click(ministryCombobox);

    expect(
      await findByRole('option', { name: 'Office (Capacity)' }),
    ).toBeInTheDocument();
    userEvent.click(getByRole('option', { name: 'Field (Campus Ministry)' }));

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNewStaffQuestionnaire',
        {
          input: {
            accountListId: 'account-list-1',
            attributes: { ministryName: 'Field' },
          },
        },
      ),
    );
  });

  it('disables the ministry select while the OneApp list loads', () => {
    const { getByRole } = render(<TestComponent />);

    expect(
      getByRole('combobox', {
        name: 'What ministry are you expecting to serve with?',
      }),
    ).toHaveAttribute('aria-disabled', 'true');
  });

  it('populates the nearest-city options from the geographic constants', async () => {
    const { getByRole, findByRole } = render(<TestComponent />);

    const cityCombobox = await findByRole('combobox', {
      name: 'Is your ministry assignment location within 50 miles of one of these cities?',
    });
    await waitFor(() =>
      expect(cityCombobox).not.toHaveAttribute('aria-disabled', 'true'),
    );
    userEvent.click(cityCombobox);

    expect(
      await findByRole('option', { name: 'Atlanta, GA' }),
    ).toBeInTheDocument();
    expect(getByRole('option', { name: 'Miami, FL' })).toBeInTheDocument();
  });

  it('leaves international locations out of the nearest-city options', async () => {
    const { findByRole, queryByRole } = render(<TestComponent />);

    const cityCombobox = await findByRole('combobox', {
      name: 'Is your ministry assignment location within 50 miles of one of these cities?',
    });
    await waitFor(() =>
      expect(cityCombobox).not.toHaveAttribute('aria-disabled', 'true'),
    );
    userEvent.click(cityCombobox);

    expect(
      await findByRole('option', { name: 'Atlanta, GA' }),
    ).toBeInTheDocument();
    expect(
      queryByRole('option', { name: 'Singapore' }),
    ).not.toBeInTheDocument();
  });

  it('offers Field (Campus Ministry) and Office (Capacity) assignment types', () => {
    const { getByRole } = render(<TestComponent />);

    expect(
      getByRole('radio', { name: 'Field (Campus Ministry)' }),
    ).toBeInTheDocument();
    expect(
      getByRole('radio', { name: 'Office (Capacity)' }),
    ).toBeInTheDocument();
  });

  it('saves FIELD when the field assignment is chosen', async () => {
    const mutationSpy = jest.fn();
    const { getByRole } = render(<TestComponent onCall={mutationSpy} />);

    userEvent.click(getByRole('radio', { name: 'Field (Campus Ministry)' }));

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNewStaffQuestionnaire',
        {
          input: {
            accountListId: 'account-list-1',
            attributes: { assignmentType: 'FIELD' },
          },
        },
      ),
    );
  });

  it('shows a loading indicator in place of the city field until the constants load', () => {
    const { getByRole, queryByRole } = render(<TestComponent />);

    expect(getByRole('progressbar')).toBeInTheDocument();
    expect(
      queryByRole('combobox', {
        name: 'Is your ministry assignment location within 50 miles of one of these cities?',
      }),
    ).not.toBeInTheDocument();
  });

  it('asks for the city once the empty location field is touched', async () => {
    const { getByRole, findByText } = render(<TestComponent />);

    userEvent.click(
      getByRole('textbox', {
        name: 'What city is your expected ministry assignment in?',
      }),
    );
    userEvent.tab();

    expect(
      await findByText('Please enter the city of your ministry assignment'),
    ).toBeInTheDocument();
  });

  it('renders the assignment-location question as a label above the field', () => {
    const { getByText } = render(<TestComponent />);

    expect(
      getByText('What city is your expected ministry assignment in?').tagName,
    ).toBe('SPAN');
  });

  it('surfaces a load failure when no ministries are available', async () => {
    const { findByRole, findByText } = render(
      <NsoMpdQuestionnaireTestWrapper ministries={[]}>
        <MinistryDetails />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    expect(await findByText('Failed to load ministries')).toBeInTheDocument();
    expect(
      await findByRole('combobox', {
        name: 'What ministry are you expecting to serve with?',
      }),
    ).toHaveAttribute('aria-disabled', 'true');
  });
  it('disables the city field once the questionnaire is submitted', async () => {
    const { getByRole } = render(
      <NsoMpdQuestionnaireTestWrapper
        newStaffQuestionnaire={{ completed: true }}
      >
        <MinistryDetails />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    await waitFor(() =>
      expect(
        getByRole('textbox', {
          name: 'What city is your expected ministry assignment in?',
        }),
      ).toBeDisabled(),
    );
  });
});
