import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { mockSession } from '__tests__/util/mockSession';
import { HcmQuery } from 'src/components/HrTools/Shared/HcmData/Hcm.generated';
import { GetUserQuery } from 'src/components/User/GetUser.generated';
import { UsStaffGroupEnum, UserTypeEnum } from 'src/graphql/types.generated';
import { NsSalaryCalculatorAccess } from './NsSalaryCalculatorAccess';

const mutationSpy = jest.fn();

/** What HCM answers for the API's new staff switch */
type HcmAnswer = boolean | 'unavailable' | 'pending';

const hcmMock = (hcm: HcmAnswer) => {
  if (hcm === 'pending') {
    return () => new Promise(() => {});
  }
  if (hcm === 'unavailable') {
    return () => {
      throw new GraphQLError('HCM UserInfo report unavailable', {
        extensions: { code: 'HCM_UNAVAILABLE' },
      });
    };
  }
  return [{ newStaffSalaryRequestEligible: hcm }];
};

interface TestComponentProps {
  hcm?: HcmAnswer;
  usStaffGroup?: UsStaffGroupEnum;
}

const TestComponent: React.FC<TestComponentProps> = ({
  hcm = true,
  usStaffGroup = UsStaffGroupEnum.NewStaff,
}) => (
  <TestRouter router={{ query: { accountListId: 'account-list-1' } }}>
    <GqlMockedProvider<{ GetUser: GetUserQuery; Hcm: HcmQuery }>
      mocks={{
        GetUser: { user: { userType: UserTypeEnum.UsStaff, usStaffGroup } },
        Hcm: { hcm: hcmMock(hcm) as never },
      }}
      onCall={mutationSpy}
    >
      <NsSalaryCalculatorAccess>
        <span>The form</span>
      </NsSalaryCalculatorAccess>
    </GqlMockedProvider>
  </TestRouter>
);

const limitedAccessText = 'Access to this feature is limited.';

describe('NsSalaryCalculatorAccess', () => {
  beforeEach(() => {
    mockSession({ developer: false });
  });

  afterEach(() => {
    mockSession({});
    process.env.DEVELOPMENT_ENV = 'false';
  });

  it('shows the form to new staff while the API switch is on', async () => {
    const { findByText, queryByText } = render(<TestComponent />);

    expect(await findByText('The form')).toBeInTheDocument();
    expect(queryByText(limitedAccessText)).not.toBeInTheDocument();
  });

  it.each<[string, HcmAnswer]>([
    ['the API switch is off', false],
    ['HCM is unavailable', 'unavailable'],
  ])('shows limited access to new staff when %s', async (_label, hcm) => {
    const { findByText, queryByText } = render(<TestComponent hcm={hcm} />);

    expect(await findByText(limitedAccessText)).toBeInTheDocument();
    expect(queryByText('The form')).not.toBeInTheDocument();
  });

  it('shows limited access to senior staff without asking HCM', async () => {
    const { findByText } = render(
      <TestComponent usStaffGroup={UsStaffGroupEnum.SeniorStaff} />,
    );

    expect(await findByText(limitedAccessText)).toBeInTheDocument();
    await act(async () => {});
    expect(mutationSpy).not.toHaveGraphqlOperation('Hcm');
  });

  it('shows only the loading spinner until HCM answers', async () => {
    const { getByTestId, queryByText } = render(
      <TestComponent hcm="pending" />,
    );

    await waitFor(() => expect(mutationSpy).toHaveGraphqlOperation('GetUser'));
    await act(async () => {});

    expect(getByTestId('Loading')).toBeInTheDocument();
    expect(queryByText(limitedAccessText)).not.toBeInTheDocument();
    expect(queryByText('The form')).not.toBeInTheDocument();
  });

  it.each<[string, HcmAnswer]>([
    ['the API switch is off', false],
    ['HCM has not answered', 'pending'],
  ])(
    'shows the form to a developer in a development env when %s',
    async (_label, hcm) => {
      process.env.DEVELOPMENT_ENV = 'true';
      mockSession({ developer: true });

      const { findByText, queryByText } = render(<TestComponent hcm={hcm} />);

      expect(await findByText('The form')).toBeInTheDocument();
      expect(queryByText(limitedAccessText)).not.toBeInTheDocument();
    },
  );
});
