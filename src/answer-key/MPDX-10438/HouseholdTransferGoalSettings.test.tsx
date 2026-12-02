import React, { createRef } from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Formik, FormikProps } from 'formik';
import { FinancialInformationSection } from 'src/components/HrTools/NsGoalCalculator/GoalSettings/Sections/FinancialInformationSection';
import { GoalSettingsSectionProps } from 'src/components/HrTools/NsGoalCalculator/GoalSettings/goalSettingsSectionProps';
import {
  NsGoalCalculatorTestWrapper,
  defaultGoalCalculation,
} from 'src/components/HrTools/NsGoalCalculator/NsGoalCalculatorTestWrapper';

const SHARED_HEADER = 'John (Joining) & Jane (Senior)';

const defaultProps: GoalSettingsSectionProps = {
  hasSpouse: true,
  seniorStaff: true,
  calculations: defaultGoalCalculation.calculations,
  primaryName: 'John',
  spouseName: 'Jane',
  visibleHeaders: ['John (Joining)', 'Jane (Senior)'],
  sharedHeader: SHARED_HEADER,
  attendee: null,
};

const initialValues = {
  annualRequestedSalary: 0,
  spouseRequestedAnnualSalary: 0,
  contribution403bPercentage: 0,
  spouseContribution403bPercentage: 0,
  spouseMhaAmount: 0,
  staffConferenceTransfer: 0,
  accountTransfers: 0,
  advocacyTransfers: 0,
  geographicLocation: '',
  studentLoanMonthlyPayment: 0,
  carLoanMonthlyPayment: 0,
  creditCardDebtMonthlyPayment: 0,
  otherExpenses: 0,
};

type Values = typeof initialValues;

const TestComponent: React.FC<
  Partial<GoalSettingsSectionProps> & {
    formikRef?: React.Ref<FormikProps<Values>>;
  }
> = ({ formikRef, ...overrides }) => (
  <NsGoalCalculatorTestWrapper>
    <Formik<Values>
      innerRef={formikRef}
      initialValues={initialValues}
      onSubmit={jest.fn()}
    >
      <FinancialInformationSection {...defaultProps} {...overrides} />
    </Formik>
  </NsGoalCalculatorTestWrapper>
);

const isBefore = (first: Element, second: Element): boolean =>
  Boolean(
    first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING,
  );

describe('MPDX-10438 Goal Settings: household staff conference and transfers', () => {
  it('AC6: shows both rows under the shared household header, before Geographic Location', () => {
    const { getByRole, getByText } = render(<TestComponent />);

    const sharedHeader = getByText(SHARED_HEADER);
    const conference = getByRole('spinbutton', {
      name: 'Staff Conference Transfer',
    });
    const transfers = getByRole('spinbutton', { name: 'Account Transfers' });
    const geographicLocation = getByRole('combobox', {
      name: 'Geographic Location',
    });

    expect(isBefore(sharedHeader, conference)).toBe(true);
    expect(isBefore(conference, transfers)).toBe(true);
    expect(isBefore(transfers, geographicLocation)).toBe(true);
  });

  it('AC6: keeps MHA Amount and Advocacy above the shared household header', () => {
    const { getByRole, getByText } = render(<TestComponent />);

    const sharedHeader = getByText(SHARED_HEADER);
    const mha = getByRole('spinbutton', { name: 'MHA Amount' });
    const advocacy = getByRole('spinbutton', { name: /^Advocacy/ });

    expect(isBefore(mha, sharedHeader)).toBe(true);
    expect(isBefore(advocacy, sharedHeader)).toBe(true);
  });

  it('AC7: names the two inputs without a person and keeps the Senior Staff Only note', () => {
    const { getByRole, queryByRole, getByText, getAllByText } = render(
      <TestComponent />,
    );

    expect(
      getByRole('spinbutton', { name: 'Staff Conference Transfer' }),
    ).toBeInTheDocument();
    expect(
      getByRole('spinbutton', { name: 'Account Transfers' }),
    ).toBeInTheDocument();
    expect(
      queryByRole('spinbutton', { name: /^Staff Conference Transfer — / }),
    ).not.toBeInTheDocument();
    expect(
      queryByRole('spinbutton', { name: /^Account Transfers — / }),
    ).not.toBeInTheDocument();

    // Both moved rows keep their note: two "Senior Staff Only" notes sit
    // between the shared household header and Geographic Location
    const sharedHeader = getByText(SHARED_HEADER);
    const geographicLocation = getByRole('combobox', {
      name: 'Geographic Location',
    });
    const householdNotes = getAllByText('Senior Staff Only').filter(
      (note) =>
        isBefore(sharedHeader, note) && isBefore(note, geographicLocation),
    );
    expect(householdNotes).toHaveLength(2);
  });

  it('AC8: hides both inputs when the spouse is not senior staff', () => {
    const { queryByRole } = render(<TestComponent seniorStaff={false} />);

    expect(
      queryByRole('spinbutton', { name: /Staff Conference Transfer/ }),
    ).not.toBeInTheDocument();
    expect(
      queryByRole('spinbutton', { name: /Account Transfers/ }),
    ).not.toBeInTheDocument();
  });

  it('AC8: hides both inputs for a single new staff member', () => {
    const { queryByRole } = render(
      <TestComponent
        hasSpouse={false}
        seniorStaff={false}
        visibleHeaders={['John (Joining)']}
        sharedHeader="John (Joining)"
      />,
    );

    expect(
      queryByRole('spinbutton', { name: /Staff Conference Transfer/ }),
    ).not.toBeInTheDocument();
    expect(
      queryByRole('spinbutton', { name: /Account Transfers/ }),
    ).not.toBeInTheDocument();
  });

  it('AC9: editing the inputs updates the saved form values', async () => {
    const formikRef = createRef<FormikProps<Values>>();
    const { getByRole } = render(<TestComponent formikRef={formikRef} />);

    const conference = getByRole('spinbutton', {
      name: 'Staff Conference Transfer',
    });
    userEvent.clear(conference);
    userEvent.type(conference, '150');

    const transfers = getByRole('spinbutton', { name: 'Account Transfers' });
    userEvent.clear(transfers);
    userEvent.type(transfers, '75');

    await waitFor(() => {
      expect(Number(formikRef.current?.values.staffConferenceTransfer)).toBe(
        150,
      );
      expect(Number(formikRef.current?.values.accountTransfers)).toBe(75);
    });
  });
});
