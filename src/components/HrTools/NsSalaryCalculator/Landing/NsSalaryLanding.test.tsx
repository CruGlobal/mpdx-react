import React from 'react';
import { render } from '@testing-library/react';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { GetUserQuery } from 'src/components/User/GetUser.generated';
import {
  SalaryRequest,
  SalaryRequestFormType,
  SalaryRequestStatusEnum,
} from 'src/graphql/types.generated';
import { NsSalaryLanding } from './NsSalaryLanding';
import { NsSalaryLandingQuery } from './NsSalaryLanding.generated';

/** The API raises for these when no sent New Staff goal names the person */
const raiseGoalNotFound = () => {
  throw new Error('No sent New Staff goal names this staff member');
};

const TestComponent: React.FC = () => (
  <TestRouter>
    <GqlMockedProvider<{
      GetUser: GetUserQuery;
      NsSalaryLanding: Omit<NsSalaryLandingQuery, 'latestSalaryRequest'> & {
        latestSalaryRequest: SalaryRequest;
      };
    }>
      mocks={{
        GetUser: { user: { staffAccountId: 'staff-account-1' } },
        NsSalaryLanding: {
          newStaffGoalCalculation: { id: 'goal-1' },
          latestSalaryRequest: {
            id: 'ns-request-1',
            requestType: SalaryRequestFormType.NewStaff,
            status: SalaryRequestStatusEnum.InProgress,
            newStaffCalculations: raiseGoalNotFound as never,
            spouseNewStaffCalculations: raiseGoalNotFound as never,
          },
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
});
