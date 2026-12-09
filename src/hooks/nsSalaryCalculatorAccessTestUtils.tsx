import React from 'react';
import { GraphQLError } from 'graphql';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { HcmQuery } from 'src/components/HrTools/Shared/HcmData/Hcm.generated';
import { GetUserQuery } from 'src/components/User/GetUser.generated';
import { UsStaffGroupEnum, UserTypeEnum } from 'src/graphql/types.generated';
import { NewStaffQuestionnaireStatusQuery } from './NewStaffQuestionnaireStatus.generated';
import { UserOptionQuery } from './UserPreference.generated';

export const mutationSpy = jest.fn();

/**
 * What HCM answers for the API's new staff switch: the field's value, an error with this code, or
 * no answer yet
 */
export type HcmAnswer = boolean | { errorCode: string } | 'pending';

export interface WrapperOptions {
  usStaffGroup?: UsStaffGroupEnum;
  /** Whether the user has confirmed their staff group in MPDX */
  groupConfirmed?: boolean;
  hcm?: HcmAnswer;
}

const hcmMock = (hcm: HcmAnswer) => {
  if (hcm === 'pending') {
    return () => new Promise(() => {});
  }
  if (typeof hcm === 'object') {
    return () => {
      throw new GraphQLError('HCM failed', {
        extensions: { code: hcm.errorCode },
      });
    };
  }
  return [{ newStaffSalaryRequestEligible: hcm }];
};

export const makeWrapper = ({
  usStaffGroup = UsStaffGroupEnum.NewStaff,
  groupConfirmed = true,
  hcm = true,
}: WrapperOptions = {}) => {
  const Wrapper: React.FC<{ children: React.ReactElement }> = ({
    children,
  }) => (
    <TestRouter>
      <GqlMockedProvider<{
        GetUser: GetUserQuery;
        UserOption: UserOptionQuery;
        NewStaffQuestionnaireStatus: NewStaffQuestionnaireStatusQuery;
        Hcm: HcmQuery;
      }>
        mocks={{
          GetUser: {
            user: {
              userType: UserTypeEnum.UsStaff,
              usStaffGroup,
              spouseUsStaffGroup: null,
              staffAccountId: 'staff-account-1',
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
          NewStaffQuestionnaireStatus: { newStaffQuestionnaire: null },
          Hcm: { hcm: hcmMock(hcm) as never },
        }}
        onCall={mutationSpy}
      >
        {children}
      </GqlMockedProvider>
    </TestRouter>
  );
  return Wrapper;
};
