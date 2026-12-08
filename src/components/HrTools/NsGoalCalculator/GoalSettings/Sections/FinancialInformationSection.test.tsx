import React from 'react';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Formik } from 'formik';
import {
  NsGoalCalculatorTestWrapper,
  NsGoalCalculatorTestWrapperProps,
  defaultGoalCalculation,
} from '../../NsGoalCalculatorTestWrapper';
import { GoalSettingsSectionProps } from '../goalSettingsSectionProps';
import { FinancialInformationSection } from './FinancialInformationSection';

const defaultProps: GoalSettingsSectionProps = {
  hasSpouse: true,
  seniorStaff: false,
  calculations: defaultGoalCalculation.calculations,
  primaryName: 'John',
  spouseName: 'Jane',
  visibleHeaders: ['John (Joining)', 'Jane (Senior)'],
  sharedHeader: 'John (Joining) & Jane (Senior)',
  attendee: null,
  childcareOffered: true,
};

const TestComponent: React.FC<
  Partial<GoalSettingsSectionProps> & {
    constantsMock?: NsGoalCalculatorTestWrapperProps['constantsMock'];
  }
> = ({ constantsMock, ...overrides }) => (
  <NsGoalCalculatorTestWrapper constantsMock={constantsMock}>
    <Formik
      initialValues={{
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
      }}
      onSubmit={jest.fn()}
    >
      <FinancialInformationSection {...defaultProps} {...overrides} />
    </Formik>
  </NsGoalCalculatorTestWrapper>
);

describe('FinancialInformationSection', () => {
  it('renders the primary editable fields and the geographic location selector', () => {
    const { getByRole } = render(<TestComponent />);

    expect(
      getByRole('spinbutton', { name: 'Annual Requested Salary — John' }),
    ).toBeInTheDocument();
    expect(
      getByRole('spinbutton', { name: '403(b) Contribution — John' }),
    ).toBeInTheDocument();
    expect(
      getByRole('spinbutton', { name: 'Student Loan Payment' }),
    ).toBeInTheDocument();
    expect(
      getByRole('spinbutton', { name: 'Car Loan Payment' }),
    ).toBeInTheDocument();
    expect(
      getByRole('spinbutton', { name: 'Credit Card Payment' }),
    ).toBeInTheDocument();
    expect(
      getByRole('spinbutton', { name: 'Other Expenses' }),
    ).toBeInTheDocument();
    expect(
      getByRole('combobox', { name: 'Geographic Location' }),
    ).toBeInTheDocument();
  });

  it('renders spouse columns when there is a spouse', () => {
    const { getByRole } = render(<TestComponent />);

    expect(
      getByRole('spinbutton', { name: 'Annual Requested Salary — Jane' }),
    ).toBeInTheDocument();
    expect(
      getByRole('spinbutton', { name: '403(b) Contribution — Jane' }),
    ).toBeInTheDocument();
  });

  it('omits spouse columns when there is no spouse', () => {
    const { getByRole, queryByRole } = render(
      <TestComponent hasSpouse={false} />,
    );

    expect(
      getByRole('spinbutton', { name: 'Annual Requested Salary — John' }),
    ).toBeInTheDocument();
    expect(
      queryByRole('spinbutton', { name: 'Annual Requested Salary — Jane' }),
    ).not.toBeInTheDocument();
    expect(
      queryByRole('spinbutton', { name: '403(b) Contribution — Jane' }),
    ).not.toBeInTheDocument();
  });

  it('hides the senior-staff-only rows by default', () => {
    const { queryByRole, queryByText } = render(<TestComponent />);

    expect(
      queryByRole('spinbutton', { name: 'MHA Amount' }),
    ).not.toBeInTheDocument();
    expect(
      queryByRole('spinbutton', { name: /Staff Conference Transfer/ }),
    ).not.toBeInTheDocument();
    expect(
      queryByRole('spinbutton', { name: /Account Transfers/ }),
    ).not.toBeInTheDocument();
    expect(queryByText('Senior Staff Only')).not.toBeInTheDocument();
  });

  it('shows the senior-staff-only rows for senior staff', () => {
    const { getByRole, getAllByText } = render(<TestComponent seniorStaff />);

    expect(getByRole('spinbutton', { name: 'MHA Amount' })).toBeInTheDocument();
    expect(
      getByRole('spinbutton', { name: 'Staff Conference Transfer' }),
    ).toBeInTheDocument();
    expect(
      getByRole('spinbutton', { name: 'Account Transfers' }),
    ).toBeInTheDocument();
    expect(
      getByRole('spinbutton', { name: 'Advocacy — John' }),
    ).toBeInTheDocument();
    expect(getAllByText('Senior Staff Only')).toHaveLength(4);
  });

  it('shows the staff conference and account transfer rows as household amounts', () => {
    const { getByRole, getByText } = render(<TestComponent seniorStaff />);

    const isBefore = (first: Element, second: Element) =>
      Boolean(
        first.compareDocumentPosition(second) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      );
    const sharedHeader = getByText('John (Joining) & Jane (Senior)');
    const advocacy = getByRole('spinbutton', { name: 'Advocacy — John' });
    const conference = getByRole('spinbutton', {
      name: 'Staff Conference Transfer',
    });
    const transfers = getByRole('spinbutton', { name: 'Account Transfers' });
    const location = getByRole('combobox', { name: 'Geographic Location' });

    expect(isBefore(advocacy, sharedHeader)).toBe(true);
    expect(isBefore(sharedHeader, conference)).toBe(true);
    expect(isBefore(conference, transfers)).toBe(true);
    expect(isBefore(transfers, location)).toBe(true);
  });

  it('renders the calculated monthly 403(b) amount from the calculations prop', () => {
    const { getByText } = render(
      <TestComponent
        calculations={{
          ...defaultProps.calculations,
          contributing403bAmount: 150,
          spouseContributing403bAmount: 200,
        }}
      />,
    );

    expect(getByText('$150.00')).toBeInTheDocument();
    expect(getByText('$200.00')).toBeInTheDocument();
  });

  it('lists the geographic location options from the constants query', async () => {
    const { getByRole, findByRole } = render(<TestComponent />);

    userEvent.click(getByRole('combobox', { name: 'Geographic Location' }));

    expect(
      await findByRole('option', { name: 'Orlando, FL' }),
    ).toBeInTheDocument();
  });

  it('leaves international locations out of the geographic location options', async () => {
    const { getByRole, findByRole, queryByRole } = render(
      <TestComponent
        constantsMock={{
          mpdGoalGeographicConstants: [
            { location: 'Orlando, FL', percentageMultiplier: 0.06 },
            { location: 'Singapore', percentageMultiplier: 1.54 },
          ],
        }}
      />,
    );

    userEvent.click(getByRole('combobox', { name: 'Geographic Location' }));

    expect(
      await findByRole('option', { name: 'Orlando, FL' }),
    ).toBeInTheDocument();
    expect(
      queryByRole('option', { name: 'Singapore' }),
    ).not.toBeInTheDocument();
  });

  it('clarifies that the Geographic Location field is the geographic multiplier', () => {
    const { getByText } = render(<TestComponent />);

    expect(
      getByText("Determines staff's cost-of-living multiplier"),
    ).toBeInTheDocument();
  });

  it('explains that the requested salary defaults when blank', () => {
    const { getByText } = render(<TestComponent />);

    expect(
      getByText('Leave blank to use the default salary.'),
    ).toBeInTheDocument();
  });
});

describe('FinancialInformationSection solid monthly support', () => {
  it('shows the line 17 field with the calculated amount', () => {
    const { getByRole, getByText } = render(
      <TestComponent
        seniorStaff={false}
        calculations={{
          ...defaultGoalCalculation.calculations,
          calculatedSolidMonthlySupport: 7000,
        }}
      />,
    );

    expect(
      getByRole('spinbutton', { name: 'Solid Monthly Support' }),
    ).toBeInTheDocument();
    expect(
      getByText(
        'Line 17. Leave blank to use the amount from the 14 Month Report: $7,000.00',
      ),
    ).toBeInTheDocument();
  });

  it('hides the field for a scenario goal, which has no account list', () => {
    const { queryByRole } = render(
      <TestComponent
        calculations={{
          ...defaultGoalCalculation.calculations,
          calculatedSolidMonthlySupport: null,
        }}
      />,
    );

    expect(
      queryByRole('spinbutton', { name: 'Solid Monthly Support' }),
    ).not.toBeInTheDocument();
  });
});
