import React from 'react';
import { ThemeProvider } from '@emotion/react';
import { render } from '@testing-library/react';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { AsrStatusEnum } from 'src/graphql/types.generated';
import theme from 'src/theme';
import { AdditionalSalaryRequest } from './AdditionalSalaryRequest';
import { AdditionalSalaryRequestQuery } from './AdditionalSalaryRequest.generated';
import { AdditionalSalaryRequestProvider } from './Shared/AdditionalSalaryRequestContext';

const accountListId = 'account-list-1';

const mockRequest = {
  id: 'request-1',
  status: AsrStatusEnum.InProgress,
  asrYear: 2024,
  currentYearBackpayAllowed: true,
  totalAdditionalSalaryRequested: 5000,
  currentYearSalaryNotReceived: 1000,
  previousYearSalaryNotReceived: 500,
  phoneNumber: '555-123-4567',
  feedback: null,
  submittedAt: null,
  approvedAt: null,
  updatedAt: '2024-01-01T00:00:00Z',
  personNumber: '12345',
  additionalSalaryWithinMax: 2000,
  adoption: 0,
  counselingNonMedical: 0,
  healthcareExpensesExceedingLimit: 0,
  babysittingMinistryEvents: 0,
  childrenMinistryTripExpenses: 0,
  childrenCollegeEducation: 0,
  movingExpense: 0,
  seminary: 0,
  housingDownPayment: 0,
  autoPurchase: 0,
  expensesNotApprovedWithin90Days: 0,
  usingSpouseSalary: false,
  calculations: {
    currentSalaryCap: 50000,
    staffAccountBalance: 10000,
    staffAccountDeficitLimit: 0,
    unpaidHouseholdAsrAmount: 0,
    unpaidHouseholdAsrs: [],
    availableStaffAccountBalance: 10000,
    ytdAsrAmount: 0,
    grossAnnualSalary: 40000,
    outstandingSalaryRequest: false,
  },
  spouseCalculations: null,
  user: {
    id: 'user-1',
    firstName: 'John',
    lastName: 'Doe',
  },
};

const mockHcmData = {
  hcm: [
    {
      id: 'hcm-1',
      salaryRequestEligible: true,
      asrEit: {
        asrEligibility: true,
      },
      staffInfo: {
        preferredName: 'John',
        emailAddress: 'john.doe@example.com',
        primaryPhoneNumber: '555-123-4567',
      },
    },
  ],
};

interface TestWrapperProps {
  mocks?: {
    AdditionalSalaryRequest?: Partial<AdditionalSalaryRequestQuery>;
  };
  onCall?: jest.Mock;
}

const TestWrapper: React.FC<TestWrapperProps> = ({
  mocks = {},
  onCall = jest.fn(),
}) => {
  const defaultMocks = {
    AdditionalSalaryRequest: {
      latestAdditionalSalaryRequest: mockRequest,
    },
    HcmData: mockHcmData,
    StaffAccountId: {
      user: {
        staffAccountId: 'staff-account-1',
      },
    },
    ...mocks,
  };

  return (
    <ThemeProvider theme={theme}>
      <SnackbarProvider>
        <TestRouter
          router={{
            query: {
              accountListId,
            },
          }}
        >
          <GqlMockedProvider mocks={defaultMocks} onCall={onCall}>
            <AdditionalSalaryRequestProvider>
              <AdditionalSalaryRequest />
            </AdditionalSalaryRequestProvider>
          </GqlMockedProvider>
        </TestRouter>
      </SnackbarProvider>
    </ThemeProvider>
  );
};

describe('AdditionalSalaryRequest', () => {
  it('renders the Additional Salary Request page title', async () => {
    const { findByText } = render(<TestWrapper />);

    expect(
      await findByText('Your Additional Salary Request'),
    ).toBeInTheDocument();
  });

  it('shows loading skeleton while data is loading', () => {
    const { container } = render(<TestWrapper />);

    // The skeleton should be present initially before data loads
    expect(container.querySelector('.MuiSkeleton-root')).toBeInTheDocument();
  });

  it('displays title when there are no requests', async () => {
    const { findByText, queryByText } = render(
      <TestWrapper
        mocks={{
          AdditionalSalaryRequest: {
            latestAdditionalSalaryRequest: null,
          },
        }}
      />,
    );

    // Title should still be displayed
    expect(
      await findByText('Your Additional Salary Request'),
    ).toBeInTheDocument();
    // No pending request message should be shown
    expect(queryByText(/currently has a pending request/i)).toBeNull();
  });

  it('displays pending request message when status is Pending', async () => {
    const pendingRequest = {
      ...mockRequest,
      status: AsrStatusEnum.Pending,
      submittedAt: '2024-01-15T00:00:00Z',
    };

    const { findByText } = render(
      <TestWrapper
        mocks={{
          AdditionalSalaryRequest: {
            latestAdditionalSalaryRequest: pendingRequest,
          },
        }}
      />,
    );

    expect(
      await findByText(/currently has a pending request/i),
    ).toBeInTheDocument();
    expect(await findByText('Requested on:')).toBeInTheDocument();
    expect(await findByText(/Jan 15, 2024/)).toBeInTheDocument();
  });

  it('renders CurrentRequest component for in-progress request', async () => {
    const { findByText } = render(<TestWrapper />);

    expect(await findByText('In Progress')).toBeInTheDocument();
  });

  it('renders ApprovedRequest component for approved not paid request', async () => {
    const approvedRequest = {
      ...mockRequest,
      status: AsrStatusEnum.ApprovedNotPaid,
      approvedAt: '2024-02-01T00:00:00Z',
    };

    const { findByText, getByText } = render(
      <TestWrapper
        mocks={{
          AdditionalSalaryRequest: {
            latestAdditionalSalaryRequest: approvedRequest,
          },
        }}
      />,
    );

    expect(await findByText('Request approved on:')).toBeInTheDocument();
    expect(getByText(/Feb 1, 2024/)).toBeInTheDocument();
    expect(getByText('Payroll processing')).toBeInTheDocument();
    expect(
      await findByText(/Pending Additional Salary Request/i),
    ).toBeInTheDocument();
  });

  it('renders ApprovedRequest component for approved and paid request', async () => {
    const approvedRequest = {
      ...mockRequest,
      status: AsrStatusEnum.ApprovedAndPaid,
      approvedAt: '2024-02-01T00:00:00Z',
    };

    const { findByText, getByText } = render(
      <TestWrapper
        mocks={{
          AdditionalSalaryRequest: {
            latestAdditionalSalaryRequest: approvedRequest,
          },
        }}
      />,
    );

    expect(await findByText('Request processed')).toBeInTheDocument();
    expect(getByText('Request complete')).toBeInTheDocument();
    expect(
      await findByText(/Pending Additional Salary Request/i),
    ).toBeInTheDocument();
  });

  it('renders action required status with feedback', async () => {
    const actionRequiredRequest = {
      ...mockRequest,
      status: AsrStatusEnum.ActionRequired,
      feedback: 'Please provide additional documentation',
      submittedAt: '2024-01-15T00:00:00Z',
    };

    const { findByText } = render(
      <TestWrapper
        mocks={{
          AdditionalSalaryRequest: {
            latestAdditionalSalaryRequest: actionRequiredRequest,
          },
        }}
      />,
    );

    expect(await findByText('Action required:')).toBeInTheDocument();
    expect(
      await findByText('Please provide additional documentation'),
    ).toBeInTheDocument();
  });

  it('displays action required message when request needs action', async () => {
    const actionRequiredRequest = {
      ...mockRequest,
      status: AsrStatusEnum.ActionRequired,
      feedback: 'Need more info',
    };

    const { findByText } = render(
      <TestWrapper
        mocks={{
          AdditionalSalaryRequest: {
            latestAdditionalSalaryRequest: actionRequiredRequest,
          },
        }}
      />,
    );

    expect(
      await findByText(/Action is required to complete your pending request/i),
    ).toBeInTheDocument();
  });

  it('displays pending request card for in progress status', async () => {
    const { findByText } = render(<TestWrapper />);

    expect(
      await findByText(/Pending Additional Salary Request/i),
    ).toBeInTheDocument();
  });

  it('renders sidebar with correct title', async () => {
    const { findByLabelText } = render(<TestWrapper />);

    expect(
      await findByLabelText('Additional Salary Request Sections'),
    ).toBeInTheDocument();
  });
});
