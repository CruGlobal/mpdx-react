import React from 'react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AutosaveForm } from 'src/components/Shared/Autosave/AutosaveForm';
import {
  ProgressiveApprovalTierReasonEnum,
  UserPersonTypeEnum,
} from 'src/graphql/types.generated';
import { SalaryCalculatorTestWrapper } from '../../SalaryCalculatorTestWrapper';
import { RequestedSalaryCard } from './RequestedSalaryCard';

describe('RequestedSalaryCard SOSA', () => {
  it('saves the SOSA user requested salary as they type, without leaving the box', async () => {
    const mutationSpy = jest.fn();
    const { findByRole } = render(
      <SalaryCalculatorTestWrapper
        hasSpouse={false}
        hcmUser={{
          staffInfo: {
            userPersonType: UserPersonTypeEnum.EmployeeStaffNonRmoSpouse,
          },
        }}
        salaryRequestMock={{
          calculations: {
            effectiveCap: 75000,
            hardCap: 90000,
            requestedYtdGross: 82000,
          },
          progressiveApprovalTierReason:
            ProgressiveApprovalTierReasonEnum.OverUserCap,
        }}
        onCall={mutationSpy}
      >
        <AutosaveForm>
          <RequestedSalaryCard />
        </AutosaveForm>
      </SalaryCalculatorTestWrapper>,
    );

    const input = await findByRole('textbox', { name: 'Requested salary' });
    await waitFor(() => expect(input).toBeEnabled());
    userEvent.clear(input);
    userEvent.type(input, '60000');

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('UpdateSalaryCalculation', {
        input: { attributes: { salary: 60000 } },
      }),
    );
    expect(input).toHaveFocus();
  });
});
