import React, { ReactElement } from 'react';
import { renderHook } from '@testing-library/react-hooks';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { UserTypeEnum } from 'src/graphql/types.generated';
import { useHrToolsNavItems } from 'src/hooks/useHrToolsNavItems';
import {
  FakeServerOptions,
  UsStaffGroupEnum,
  fakeServer,
  renderPage,
} from './nsSalarySetup';

jest.setTimeout(15000);

// The id sets the page the item opens: hrTools/nsSalaryCalculator
const MENU_TITLE = 'nsSalaryCalculator: New Staff Salary Calculation Form';

// The HR Tools menu titles this user sees, once the user has loaded
const menuTitles = async (options: FakeServerOptions) => {
  const server = fakeServer(options);
  const Wrapper = ({ children }: { children: ReactElement }) => (
    <TestRouter>
      <GqlMockedProvider mocks={server.mocks}>{children}</GqlMockedProvider>
    </TestRouter>
  );
  const { result, waitFor } = renderHook(() => useHrToolsNavItems(), {
    wrapper: Wrapper,
  });
  // The user's group arrives with the first query; give every gate time to settle
  await waitFor(() => expect(result.current.loading).toBe(false));
  await new Promise((resolve) => setTimeout(resolve, 200));
  return result.current.items.map(({ id, title }) => `${id}: ${title}`);
};

describe('MPDX-10458 HR Tools menu item (AC1)', () => {
  it.each([
    ['New Staff', UsStaffGroupEnum.NewStaff],
    ['New International Staff', UsStaffGroupEnum.NewInternationalStaff],
    ['New Staff Stint', UsStaffGroupEnum.NewStaffStint],
  ])('shows the item to a %s member', async (_label, usStaffGroup) => {
    expect(await menuTitles({ usStaffGroup })).toContain(MENU_TITLE);
  });

  it('shows the item to a New Staff member who has not confirmed their staff group', async () => {
    expect(
      await menuTitles({
        usStaffGroup: UsStaffGroupEnum.NewStaff,
        groupConfirmed: false,
      }),
    ).toContain(MENU_TITLE);
  });

  it.each([
    ['Senior Staff', UsStaffGroupEnum.SeniorStaff],
    ['Intern', UsStaffGroupEnum.Intern],
    ['Paid With Designation', UsStaffGroupEnum.PaidWithDesignation],
  ])('hides the item from a %s member', async (_label, usStaffGroup) => {
    // Senior staff see other HR Tools, so the list is not empty; the other two may see none
    const titles = await menuTitles({ usStaffGroup });
    expect(titles).not.toContain(MENU_TITLE);
  });

  it('is offered as a real menu item that the page answers', async () => {
    // Fails until the page exists: the menu item must lead somewhere
    const { findByText } = renderPage({ page: 'landing' });
    expect(await findByText('Start Salary Request')).toBeInTheDocument();
  });

  it.each([
    ['Senior Staff', UsStaffGroupEnum.SeniorStaff],
    ['Intern', UsStaffGroupEnum.Intern],
    ['Paid With Designation', UsStaffGroupEnum.PaidWithDesignation],
  ])(
    'shows limited access when a %s member opens the page directly',
    async (_label, usStaffGroup) => {
      const { findByRole, queryByText } = renderPage({
        page: 'landing',
        usStaffGroup,
      });
      expect(
        await findByRole('heading', {
          name: 'Access to this feature is limited.',
        }),
      ).toBeInTheDocument();
      expect(queryByText('Start Salary Request')).not.toBeInTheDocument();
    },
  );

  it('shows limited access to someone who is not US staff', async () => {
    const { findByRole } = renderPage({
      page: 'landing',
      userType: UserTypeEnum.NonCru,
    });
    expect(
      await findByRole('heading', {
        name: 'Access to this feature is limited.',
      }),
    ).toBeInTheDocument();
  });
});
