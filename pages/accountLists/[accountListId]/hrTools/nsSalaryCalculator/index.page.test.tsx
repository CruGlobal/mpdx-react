import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { act, render } from '@testing-library/react';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { mockSession } from '__tests__/util/mockSession';
import { NsSalaryLandingQuery } from 'src/components/HrTools/NsSalaryCalculator/Landing/NsSalaryLanding.generated';
import { HcmQuery } from 'src/components/HrTools/Shared/HcmData/Hcm.generated';
import { GetUserQuery } from 'src/components/User/GetUser.generated';
import { UsStaffGroupEnum, UserTypeEnum } from 'src/graphql/types.generated';
import theme from 'src/theme';
import NsSalaryCalculatorPage from './index.page';

const mutationSpy = jest.fn();

interface TestComponentProps {
  /** HCM's newStaffSalaryRequestEligible, the API's switch for the form */
  apiEligible?: boolean;
}

const TestComponent: React.FC<TestComponentProps> = ({
  apiEligible = true,
}) => (
  <ThemeProvider theme={theme}>
    <TestRouter router={{ query: { accountListId: 'account-list-1' } }}>
      <GqlMockedProvider<{
        GetUser: GetUserQuery;
        Hcm: HcmQuery;
        NsSalaryLanding: NsSalaryLandingQuery;
      }>
        mocks={{
          GetUser: {
            user: {
              userType: UserTypeEnum.UsStaff,
              usStaffGroup: UsStaffGroupEnum.NewStaff,
              staffAccountId: 'staff-account-1',
            },
          },
          Hcm: { hcm: [{ newStaffSalaryRequestEligible: apiEligible }] },
          NsSalaryLanding: {
            newStaffGoalCalculation: { id: 'goal-1' },
            latestSalaryRequest: null,
          },
        }}
        onCall={mutationSpy}
      >
        <NsSalaryCalculatorPage />
      </GqlMockedProvider>
    </TestRouter>
  </ThemeProvider>
);

const limitedAccessText = 'Access to this feature is limited.';

describe('NsSalaryCalculator landing page', () => {
  beforeEach(() => {
    mockSession({ developer: false });
  });

  afterEach(() => {
    mockSession({});
    process.env.DEVELOPMENT_ENV = 'false';
  });

  it('shows the landing to new staff while the API switch is on', async () => {
    const { findByRole, queryByText } = render(<TestComponent />);

    expect(
      await findByRole('button', { name: 'Start Salary Request' }),
    ).toBeInTheDocument();
    expect(queryByText(limitedAccessText)).not.toBeInTheDocument();
  });

  it('shows limited access to new staff while the API switch is off', async () => {
    const { findByText, queryByRole } = render(
      <TestComponent apiEligible={false} />,
    );

    expect(await findByText(limitedAccessText)).toBeInTheDocument();
    await act(async () => {});
    expect(
      queryByRole('button', { name: 'Start Salary Request' }),
    ).not.toBeInTheDocument();
    expect(mutationSpy).not.toHaveGraphqlOperation('NsSalaryLanding');
  });

  it('shows the landing to a developer in a development env while the API switch is off', async () => {
    process.env.DEVELOPMENT_ENV = 'true';
    mockSession({ developer: true });

    const { findByRole } = render(<TestComponent apiEligible={false} />);

    expect(
      await findByRole('button', { name: 'Start Salary Request' }),
    ).toBeInTheDocument();
  });
});
