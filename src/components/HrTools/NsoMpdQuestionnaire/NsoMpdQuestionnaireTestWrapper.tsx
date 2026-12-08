import { ThemeProvider } from '@mui/material/styles';
import { GraphQLError } from 'graphql';
import { MockLinkCallHandler } from 'graphql-ergonomock/dist/apollo/MockLink';
import { merge } from 'lodash';
import { SnackbarProvider } from 'notistack';
import { DeepPartial } from 'ts-essentials';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { GetUserQuery } from 'src/components/User/GetUser.generated';
import {
  GoalCalculationAge,
  NewStaffQuestionnaireMaritalStatusEnum,
  UsStaffGroupEnum,
} from 'src/graphql/types.generated';
import { AccountGeographicLocationQuery } from 'src/hooks/AccountGeographicLocation.generated';
import { GoalCalculatorConstantsQuery } from 'src/hooks/goalCalculatorConstants.generated';
import theme from 'src/theme';
import { MinistriesQuery } from './MinistryInformation/Ministries.generated';
import { NewStaffQuestionnaireQuery } from './Shared/NewStaffQuestionnaire.generated';
import { NsoMpdQuestionnaireProvider } from './Shared/NsoMpdQuestionnaireContext';

export const newStaffQuestionnaireMock: DeepPartial<
  NewStaffQuestionnaireQuery['newStaffQuestionnaire']
> = {
  // Editable unless a test submits it; a null viewer flag falls back to the staff-group guess
  completed: false,
  completedAt: null,
  deadline: null,
  locked: false,
  trainingName: null,
  trainingStartDate: null,
  viewerIsStaffMember: null,
  personNumber: '000123456',
  firstName: 'John',
  lastName: 'Doe',
  spousePersonNumber: '000789123',
  spouseFirstName: 'Jane',
  spouseJoining: false,
  maritalStatus: NewStaffQuestionnaireMaritalStatusEnum.Married,
  age: GoalCalculationAge.ThirtyToThirtyFour,
  spouseAge: GoalCalculationAge.UnderThirty,
  // New staff always start at zero; the senior-staff spouse keeps their real HCM tenure.
  tenure: 0,
  spouseTenure: 2,
  address: '123 Main St, Apt 4, Miami, FL 33101',
  studentLoanMonthlyPayment: null,
  carLoanMonthlyPayment: null,
  creditCardDebtMonthlyPayment: null,
  solidMonthlySupportOverridden: false,
  // Most tests cover a Summer training, where the childcare question shows
  childcareOffered: true,
};

type MinistryMock = { name: string; children: { name: string }[] };

export const defaultMinistries: MinistryMock[] = [
  {
    name: 'Campus Ministry',
    children: [{ name: 'University' }, { name: 'High School' }],
  },
  {
    name: 'Other Ministries',
    children: [{ name: 'Jesus Film Project' }],
  },
  { name: 'Athletes in Action', children: [] },
];

export interface NsoMpdQuestionnaireTestWrapperProps {
  hasSpouse?: boolean;
  newStaffQuestionnaire?: DeepPartial<
    NewStaffQuestionnaireQuery['newStaffQuestionnaire']
  > | null;
  onCall?: MockLinkCallHandler;
  mockPush?: jest.Mock;
  /** Override the OneApp ministries list, e.g. `[]` to exercise the load-failure state. */
  ministries?: MinistryMock[];
  /** The account's saved Geographic Location preference. Defaults to null. */
  accountGeographicLocation?: string | null;
  /** The signed-in viewer's HR staff group. Defaults to New Staff. */
  usStaffGroup?: UsStaffGroupEnum;
  /**
   * The 14 Month Report amount, the error the report raises, or a promise of the amount to hold
   * the report open. Defaults to null.
   */
  calculatedSolidMonthlySupport?:
    | number
    | null
    | GraphQLError
    | Promise<number | null>;
  children?: React.ReactNode;
}

export const NsoMpdQuestionnaireTestWrapper: React.FC<
  NsoMpdQuestionnaireTestWrapperProps
> = ({
  hasSpouse = true,
  newStaffQuestionnaire,
  onCall,
  mockPush,
  ministries = defaultMinistries,
  accountGeographicLocation = null,
  usStaffGroup = UsStaffGroupEnum.NewStaff,
  calculatedSolidMonthlySupport = null,
  children,
}) => {
  return (
    <ThemeProvider theme={theme}>
      <TestRouter router={mockPush ? { push: mockPush } : {}}>
        <GqlMockedProvider<{
          GetUser: GetUserQuery;
          GoalCalculatorConstants: GoalCalculatorConstantsQuery;
          NewStaffQuestionnaire: NewStaffQuestionnaireQuery;
          Ministries: MinistriesQuery;
          AccountGeographicLocation: AccountGeographicLocationQuery;
        }>
          mocks={{
            GetUser: {
              user: {
                avatar: 'avatar.jpg',
                staffAccountId: '000123456',
                usStaffGroup,
              },
            },
            AccountGeographicLocation: {
              accountList: {
                settings: {
                  geographicLocation: accountGeographicLocation,
                },
              },
            },
            NewStaffQuestionnaire: {
              newStaffQuestionnaire:
                newStaffQuestionnaire === null
                  ? null
                  : merge(
                      {},
                      newStaffQuestionnaireMock,
                      newStaffQuestionnaire,
                      hasSpouse
                        ? undefined
                        : {
                            maritalStatus:
                              NewStaffQuestionnaireMaritalStatusEnum.Single,
                          },
                    ),
            },
            GoalCalculatorConstants: {
              constant: {
                mpdGoalGeographicConstants: [
                  { location: 'Atlanta, GA' },
                  { location: 'Miami, FL' },
                  { location: 'None' },
                  { location: 'Singapore' },
                ],
              },
            },
            Ministries: {
              ministries,
            },
            CalculatedSolidMonthlySupport: {
              newStaffQuestionnaire: () => {
                if (calculatedSolidMonthlySupport instanceof GraphQLError) {
                  throw calculatedSolidMonthlySupport;
                }
                if (calculatedSolidMonthlySupport instanceof Promise) {
                  return calculatedSolidMonthlySupport.then((amount) => ({
                    calculatedSolidMonthlySupport: amount,
                  }));
                }
                return { calculatedSolidMonthlySupport };
              },
            },
          }}
          onCall={onCall}
        >
          <SnackbarProvider>
            <NsoMpdQuestionnaireProvider>
              {children}
            </NsoMpdQuestionnaireProvider>
          </SnackbarProvider>
        </GqlMockedProvider>
      </TestRouter>
    </ThemeProvider>
  );
};
