import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { render } from '__tests__/util/testingLibraryReactMock';
import { GetUserQuery } from 'src/components/User/GetUser.generated';
import { UsStaffGroupEnum, UserTypeEnum } from 'src/graphql/types.generated';
import { UserOptionQuery } from 'src/hooks/UserPreference.generated';
import theme from 'src/theme';
import { RequiredUserGroupEnum, UserTypeAccess } from './UserTypeAccess';

interface TestComponentProps {
  usStaffGroup: UsStaffGroupEnum;
  /** Whether the user has confirmed their staff group in MPDX */
  groupConfirmed?: boolean;
}

const TestComponent: React.FC<TestComponentProps> = ({
  usStaffGroup,
  groupConfirmed = true,
}) => (
  <ThemeProvider theme={theme}>
    <TestRouter>
      <GqlMockedProvider<{ GetUser: GetUserQuery; UserOption: UserOptionQuery }>
        mocks={{
          GetUser: {
            user: {
              userType: UserTypeEnum.UsStaff,
              usStaffGroup,
              spouseUsStaffGroup: null,
              // The landing explains a missing staff account itself
              staffAccountId: null,
              supervisesStaff: false,
              canViewNewStaffCohorts: false,
            },
          },
          UserOption: {
            userOption: {
              key: 'user_type_verified',
              value: groupConfirmed ? 'true' : 'false',
            },
          },
        }}
      >
        <UserTypeAccess requireUserGroups={RequiredUserGroupEnum.NsSalaryCalc}>
          <div>Test Content</div>
        </UserTypeAccess>
      </GqlMockedProvider>
    </TestRouter>
  </ThemeProvider>
);

describe('UserTypeAccess New Staff Salary Calculation gate', () => {
  it.each([
    UsStaffGroupEnum.NewStaff,
    UsStaffGroupEnum.NewInternationalStaff,
    UsStaffGroupEnum.NewStaffStint,
  ])('renders the page for %s with no staff account', async (usStaffGroup) => {
    const { findByText } = render(
      <TestComponent usStaffGroup={usStaffGroup} />,
    );

    expect(await findByText('Test Content')).toBeInTheDocument();
  });

  it('renders the page before the user confirms their staff group', async () => {
    const { findByText } = render(
      <TestComponent
        usStaffGroup={UsStaffGroupEnum.NewStaff}
        groupConfirmed={false}
      />,
    );

    expect(await findByText('Test Content')).toBeInTheDocument();
  });

  it.each([
    UsStaffGroupEnum.SeniorStaff,
    UsStaffGroupEnum.Intern,
    UsStaffGroupEnum.PaidWithDesignation,
  ])('renders LimitedAccess for %s', async (usStaffGroup) => {
    const { findByRole, queryByText } = render(
      <TestComponent usStaffGroup={usStaffGroup} />,
    );

    expect(
      await findByRole('heading', {
        name: 'Access to this feature is limited.',
      }),
    ).toBeInTheDocument();
    expect(queryByText('Test Content')).not.toBeInTheDocument();
  });
});
