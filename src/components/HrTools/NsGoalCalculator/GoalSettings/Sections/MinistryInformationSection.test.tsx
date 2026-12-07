import React from 'react';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Formik } from 'formik';
import {
  NsGoalCalculatorTestWrapper,
  defaultGoalCalculation,
} from '../../NsGoalCalculatorTestWrapper';
import {
  GoalSettingsAttendee,
  GoalSettingsSectionProps,
} from '../goalSettingsSectionProps';
import { MinistryInformationSection } from './MinistryInformationSection';

const attendee: GoalSettingsAttendee = {
  id: 'attendee-1',
  newStaffCohortId: 'cohort-1',
  cohortName: 'Fall NSO 2026',
  coordinators: ['Ada Lovelace'],
  ministry: { id: 'ministry-1', name: 'Field' },
  coach: null,
  canEditCoach: true,
};

const defaultProps: GoalSettingsSectionProps = {
  hasSpouse: false,
  seniorStaff: false,
  calculations: defaultGoalCalculation.calculations,
  primaryName: 'John',
  spouseName: '',
  visibleHeaders: ['John (Joining)'],
  sharedHeader: 'John (Joining)',
  attendee,
  childcareOffered: true,
};

const TestComponent: React.FC<Partial<GoalSettingsSectionProps>> = (
  overrides,
) => (
  <NsGoalCalculatorTestWrapper>
    <Formik
      initialValues={{ ministryLocation: '', assignmentType: '' }}
      onSubmit={jest.fn()}
    >
      <MinistryInformationSection {...defaultProps} {...overrides} />
    </Formik>
  </NsGoalCalculatorTestWrapper>
);

describe('MinistryInformationSection', () => {
  it.each([
    ['Field', 'Field (Campus Ministry)'],
    ['Office', 'Office (Capacity)'],
  ])('shows the attendee\'s "%s" ministry as "%s"', (name, label) => {
    const { getByRole } = render(
      <TestComponent
        attendee={{ ...attendee, ministry: { id: 'ministry-1', name } }}
      />,
    );

    expect(getByRole('textbox', { name: 'Ministry' })).toHaveValue(label);
  });

  it('offers the long Field and Office role labels', async () => {
    const { getByRole, findByRole } = render(<TestComponent />);

    userEvent.click(getByRole('combobox', { name: 'Field or Office' }));

    expect(
      await findByRole('option', { name: 'Field (Campus Ministry)' }),
    ).toBeInTheDocument();
    expect(
      getByRole('option', { name: 'Office (Capacity)' }),
    ).toBeInTheDocument();
  });
});
