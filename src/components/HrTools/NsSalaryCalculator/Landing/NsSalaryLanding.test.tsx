import React from 'react';
import { render } from '@testing-library/react';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { GetUserQuery } from 'src/components/User/GetUser.generated';
import {
  SalaryRequest,
  SalaryRequestFormType,
  SalaryRequestPayOption,
  SalaryRequestStatusEnum,
} from 'src/graphql/types.generated';
import { NsSalaryLanding } from './NsSalaryLanding';
import { NsSalaryLandingQuery } from './NsSalaryLanding.generated';

/** The API raises for these when no sent New Staff goal names the person */
const raiseGoalNotFound = () => {
  throw new Error('No sent New Staff goal names this staff member');
};

const draftRequest: Partial<SalaryRequest> = {
  id: 'ns-request-1',
  requestType: SalaryRequestFormType.NewStaff,
  status: SalaryRequestStatusEnum.InProgress,
  newStaffCalculations: raiseGoalNotFound as never,
  spouseNewStaffCalculations: raiseGoalNotFound as never,
};

const SENIOR_SPOUSE_MESSAGE =
  'Your spouse is senior staff, so you are paid as senior staff too. For now, please email HR@cru.org to set up your first salary.';

interface TestComponentProps {
  spouseJoining?: boolean | null;
  latestSalaryRequest?: Partial<SalaryRequest> | null;
}

const TestComponent: React.FC<TestComponentProps> = ({
  spouseJoining = null,
  latestSalaryRequest = draftRequest,
}) => (
  <TestRouter>
    <GqlMockedProvider<{
      GetUser: GetUserQuery;
      NsSalaryLanding: Omit<NsSalaryLandingQuery, 'latestSalaryRequest'> & {
        latestSalaryRequest: SalaryRequest | null;
      };
    }>
      mocks={{
        GetUser: { user: { staffAccountId: 'staff-account-1' } },
        NsSalaryLanding: {
          newStaffGoalCalculation: { id: 'goal-1', spouseJoining },
          latestSalaryRequest,
        },
      }}
    >
      <NsSalaryLanding />
    </GqlMockedProvider>
  </TestRouter>
);

describe('NsSalaryLanding', () => {
  it('still offers Continue and Delete for a draft whose calculations fail', async () => {
    const { findByRole, queryByText } = render(<TestComponent />);

    expect(
      await findByRole('link', { name: 'Continue Salary Request' }),
    ).toHaveAttribute(
      'href',
      '/accountLists/account-list-1/hrTools/nsSalaryCalculator/ns-request-1',
    );
    expect(
      await findByRole('button', { name: 'Delete request' }),
    ).toBeInTheDocument();
    expect(
      queryByText(
        'Your New Staff Salary Request could not be loaded. Please try again later.',
      ),
    ).not.toBeInTheDocument();
  });

  describe('household C, a senior staff spouse who is not joining', () => {
    it('tells the user to email HR with no Start button', async () => {
      const { findByText, queryByRole } = render(
        <TestComponent spouseJoining={false} latestSalaryRequest={null} />,
      );

      expect(await findByText(SENIOR_SPOUSE_MESSAGE)).toBeInTheDocument();
      expect(
        queryByRole('button', { name: 'Start Salary Request' }),
      ).not.toBeInTheDocument();
    });

    it('offers no Continue or Delete for a draft', async () => {
      const { findByText, queryByRole } = render(
        <TestComponent spouseJoining={false} />,
      );

      expect(await findByText(SENIOR_SPOUSE_MESSAGE)).toBeInTheDocument();
      expect(
        queryByRole('link', { name: 'Continue Salary Request' }),
      ).not.toBeInTheDocument();
      expect(
        queryByRole('button', { name: 'Delete request' }),
      ).not.toBeInTheDocument();
    });
  });

  it.each([true, null])(
    'offers Start when the spouse-joining answer is %p',
    async (spouseJoining) => {
      const { findByRole, queryByText } = render(
        <TestComponent
          spouseJoining={spouseJoining}
          latestSalaryRequest={null}
        />,
      );

      expect(
        await findByRole('button', { name: 'Start Salary Request' }),
      ).toBeInTheDocument();
      expect(queryByText(SENIOR_SPOUSE_MESSAGE)).not.toBeInTheDocument();
    },
  );

  describe('a sent request', () => {
    const sentRequest = (spousePayOption: SalaryRequestPayOption | null) => ({
      id: 'ns-request-1',
      requestType: SalaryRequestFormType.NewStaff,
      status: SalaryRequestStatusEnum.Pending,
      payOption: SalaryRequestPayOption.Full,
      spousePayOption,
      submittedAt: '2026-12-09T16:00:00Z',
    });

    it("shows a joining spouse's own pay choice", async () => {
      const { findByText, getByText } = render(
        <TestComponent
          spouseJoining
          latestSalaryRequest={sentRequest(SalaryRequestPayOption.Delayed)}
        />,
      );

      expect(await findByText('Spouse pay choice')).toBeInTheDocument();
      expect(getByText('Full Pay')).toBeInTheDocument();
      expect(getByText('Delayed Payroll')).toBeInTheDocument();
    });

    it('shows no spouse pay choice for a single person', async () => {
      const { findByText, queryByText } = render(
        <TestComponent latestSalaryRequest={sentRequest(null)} />,
      );

      expect(await findByText('Full Pay')).toBeInTheDocument();
      expect(queryByText('Spouse pay choice')).not.toBeInTheDocument();
    });
  });
});
