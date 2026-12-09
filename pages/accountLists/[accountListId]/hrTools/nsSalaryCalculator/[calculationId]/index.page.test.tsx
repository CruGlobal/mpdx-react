import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { act, render, waitFor } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { mockSession } from '__tests__/util/mockSession';
import { NsSalaryCalculationQuery } from 'src/components/HrTools/NsSalaryCalculator/NsSalaryCalculation.generated';
import {
  averyCalculations,
  hcmPerson,
} from 'src/components/HrTools/NsSalaryCalculator/NsSalaryCalculatorTestWrapper';
import { HcmQuery } from 'src/components/HrTools/Shared/HcmData/Hcm.generated';
import { GetUserQuery } from 'src/components/User/GetUser.generated';
import {
  SalaryRequestFormType,
  SalaryRequestStatusEnum,
  UsStaffGroupEnum,
  UserTypeEnum,
} from 'src/graphql/types.generated';
import theme from 'src/theme';
import { NsSalaryCalculatorRequestPage } from './index.page';

const mutationSpy = jest.fn();

/** HCM's newStaffSalaryRequestEligible (the API's switch for the form), or an HCM failure */
type HcmAnswer = boolean | 'unavailable';

const hcmMock = (hcm: HcmAnswer) => {
  if (hcm === 'unavailable') {
    return () => {
      throw new GraphQLError('HCM UserInfo report unavailable', {
        extensions: { code: 'HCM_UNAVAILABLE' },
      });
    };
  }
  return [{ ...hcmPerson('Avery'), newStaffSalaryRequestEligible: hcm }];
};

interface TestComponentProps {
  hcm?: HcmAnswer;
}

const TestComponent: React.FC<TestComponentProps> = ({ hcm = true }) => (
  <ThemeProvider theme={theme}>
    <SnackbarProvider>
      <TestRouter
        router={{
          query: {
            accountListId: 'account-list-1',
            calculationId: 'ns-request-1',
          },
        }}
      >
        <GqlMockedProvider<{
          GetUser: GetUserQuery;
          Hcm: HcmQuery;
          NsSalaryCalculation: NsSalaryCalculationQuery;
        }>
          mocks={{
            GetUser: {
              user: {
                userType: UserTypeEnum.UsStaff,
                usStaffGroup: UsStaffGroupEnum.NewStaff,
                staffAccountId: 'staff-account-1',
              },
            },
            Hcm: { hcm: hcmMock(hcm) as never },
            NsSalaryCalculation: {
              salaryRequest: {
                id: 'ns-request-1',
                requestType: SalaryRequestFormType.NewStaff,
                status: SalaryRequestStatusEnum.InProgress,
                newStaffCalculations: averyCalculations,
                spouseNewStaffCalculations: null,
              },
            },
          }}
          onCall={mutationSpy}
        >
          <NsSalaryCalculatorRequestPage />
        </GqlMockedProvider>
      </TestRouter>
    </SnackbarProvider>
  </ThemeProvider>
);

const limitedAccessText = 'Access to this feature is limited.';

describe('NsSalaryCalculator request page', () => {
  beforeEach(() => {
    mockSession({ developer: false });
  });

  afterEach(() => {
    mockSession({});
    process.env.DEVELOPMENT_ENV = 'false';
  });

  it('loads the request for new staff while the API switch is on', async () => {
    const { findByRole, queryByText } = render(<TestComponent />);

    expect(
      await findByRole('heading', { name: 'Your Information' }),
    ).toBeInTheDocument();
    expect(mutationSpy).toHaveGraphqlOperation('NsSalaryCalculation', {
      id: 'ns-request-1',
    });
    expect(queryByText(limitedAccessText)).not.toBeInTheDocument();
  });

  it.each<[string, HcmAnswer]>([
    ['the API switch is off', false],
    ['HCM is unavailable', 'unavailable'],
  ])(
    'shows limited access and never loads the request when %s',
    async (_label, hcm) => {
      const { findByText, queryByRole } = render(<TestComponent hcm={hcm} />);

      expect(await findByText(limitedAccessText)).toBeInTheDocument();
      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation('Hcm', {}),
      );
      await act(async () => {});
      expect(mutationSpy).not.toHaveGraphqlOperation('NsSalaryCalculation');
      expect(
        queryByRole('heading', { name: 'Your Information' }),
      ).not.toBeInTheDocument();
    },
  );

  it('loads the request for a developer in a development env while the API switch is off', async () => {
    process.env.DEVELOPMENT_ENV = 'true';
    mockSession({ developer: true });

    const { findByRole } = render(<TestComponent hcm={false} />);

    expect(
      await findByRole('heading', { name: 'Your Information' }),
    ).toBeInTheDocument();
  });
});
