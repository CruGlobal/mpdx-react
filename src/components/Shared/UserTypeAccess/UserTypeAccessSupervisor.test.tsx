import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { render } from '__tests__/util/testingLibraryReactMock';
import { GetUserQuery } from 'src/components/User/GetUser.generated';
import { UsStaffGroupEnum, UserTypeEnum } from 'src/graphql/types.generated';
import theme from 'src/theme';
import { RequiredUserGroupEnum, UserTypeAccess } from './UserTypeAccess';

interface TestComponentProps {
  userType: UserTypeEnum;
  supervisesStaff: boolean;
  requireUserGroups: RequiredUserGroupEnum;
}

const TestComponent: React.FC<TestComponentProps> = ({
  userType,
  supervisesStaff,
  requireUserGroups,
}) => (
  <ThemeProvider theme={theme}>
    <TestRouter>
      <GqlMockedProvider<{ GetUser: GetUserQuery }>
        mocks={{
          GetUser: {
            user: {
              userType,
              usStaffGroup: UsStaffGroupEnum.SeniorStaff,
              spouseUsStaffGroup: UsStaffGroupEnum.SeniorStaff,
              staffAccountId: 'staff-1',
              supervisesStaff,
              canViewNewStaffCohorts: true,
            },
          },
        }}
      >
        <UserTypeAccess requireUserGroups={requireUserGroups}>
          <div>Test Content</div>
        </UserTypeAccess>
      </GqlMockedProvider>
    </TestRouter>
  </ThemeProvider>
);

describe('UserTypeAccess MPD Supervisor gate for any user group', () => {
  it.each([
    ['Non-Cru', UserTypeEnum.NonCru],
    ['Cru Global Staff', UserTypeEnum.GlobalStaff],
  ])(
    'should render child component for a %s user who supervises staff',
    async (_label, userType) => {
      const { findByText } = render(
        <TestComponent
          userType={userType}
          requireUserGroups={RequiredUserGroupEnum.MpdSupervisor}
          supervisesStaff
        />,
      );

      expect(await findByText('Test Content')).toBeInTheDocument();
    },
  );

  it('should render LimitedAccess for a Non-Cru user who supervises no staff', async () => {
    const { findByText } = render(
      <TestComponent
        userType={UserTypeEnum.NonCru}
        requireUserGroups={RequiredUserGroupEnum.MpdSupervisor}
        supervisesStaff={false}
      />,
    );

    expect(
      await findByText(/our records show that you do not supervise any staff/i),
    ).toBeInTheDocument();
  });

  it('should keep the user type check on other gates for a Non-Cru supervisor', async () => {
    const { findByRole, queryByText } = render(
      <TestComponent
        userType={UserTypeEnum.NonCru}
        requireUserGroups={RequiredUserGroupEnum.StaffAccount}
        supervisesStaff
      />,
    );

    expect(
      await findByRole('heading', {
        name: 'Access to this feature is limited.',
      }),
    ).toBeInTheDocument();
    expect(queryByText('Test Content')).not.toBeInTheDocument();
  });
});
