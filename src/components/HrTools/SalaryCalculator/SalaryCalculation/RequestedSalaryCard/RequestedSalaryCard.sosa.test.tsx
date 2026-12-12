import { render } from '@testing-library/react';
import {
  ProgressiveApprovalTierReasonEnum,
  UserPersonTypeEnum,
} from 'src/graphql/types.generated';
import { TestComponent } from './requestedSalaryCardTestUtils';

describe('RequestedSalaryCard', () => {
  describe('SOSA over-cap Alert', () => {
    const sosaUser = {
      staffInfo: {
        userPersonType: UserPersonTypeEnum.EmployeeStaffNonRmoSpouse,
      },
    };
    const sosaMock = (requestedYtdGross: number) => ({
      calculations: { effectiveCap: 75000, hardCap: 90000, requestedYtdGross },
      progressiveApprovalTierReason:
        ProgressiveApprovalTierReasonEnum.OverUserCap,
    });

    it('renders when the SOSA user is over their hard cap', async () => {
      const { findByRole, getByRole } = render(
        <TestComponent
          hasSpouse={false}
          hcmUser={sosaUser}
          salaryRequestMock={sosaMock(90001)}
        />,
      );

      expect(await findByRole('alert')).toHaveTextContent(
        'Your request cannot be submitted. With SECA, 403(b) and any additional salary this year, your gross salary for the year would be $90,001.00. That is above your $90,000.00 SOSA salary limit, and approvals cannot raise this limit.Please lower your requested salary, or contact payroll@cru.org with any questions.',
      );
      expect(getByRole('textbox', { name: 'Requested salary' })).toBeInvalid();
    });

    it('does not render when the SOSA user is within their hard cap', async () => {
      const { findByText, getByRole, queryByRole } = render(
        <TestComponent
          hasSpouse={false}
          hcmUser={sosaUser}
          salaryRequestMock={sosaMock(82000)}
        />,
      );

      expect(await findByText('HCM loaded')).toBeInTheDocument();
      expect(queryByRole('alert')).not.toBeInTheDocument();
      expect(getByRole('textbox', { name: 'Requested salary' })).toBeValid();
    });

    it('does not render when the user is not SOSA, even if over cap', async () => {
      const { findByText, queryByRole } = render(
        <TestComponent hasSpouse={false} salaryRequestMock={sosaMock(90001)} />,
      );

      expect(await findByText('HCM loaded')).toBeInTheDocument();
      expect(queryByRole('alert')).not.toBeInTheDocument();
    });
  });
});
