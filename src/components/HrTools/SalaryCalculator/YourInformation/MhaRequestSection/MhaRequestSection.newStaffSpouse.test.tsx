import { render } from '@testing-library/react';
import {
  MinistersHousingIneligibilityReasonEnum,
  SalaryRequestPayOption,
} from 'src/graphql/types.generated';
import {
  SalaryCalculatorTestWrapper,
  SalaryCalculatorTestWrapperProps,
} from '../../SalaryCalculatorTestWrapper';
import { MhaRequestSection } from './MhaRequestSection';

const mutationSpy = jest.fn();

const TestComponent: React.FC<
  Omit<SalaryCalculatorTestWrapperProps, 'children'>
> = (props) => (
  <SalaryCalculatorTestWrapper onCall={mutationSpy} {...props}>
    <MhaRequestSection />
  </SalaryCalculatorTestWrapper>
);

describe('MhaRequestSection', () => {
  describe('with a new staff spouse', () => {
    const newStaffSpouse = {
      payOptions: [SalaryRequestPayOption.Full],
      payOption: SalaryRequestPayOption.Full,
      delayedPayroll: false,
      previouslyHiredRequired: false,
      fullSalary: 42000,
      salary: 42000,
    };

    it("shows no spouse MHA field, even with the spouse's approved MHA", async () => {
      const { findByTestId, queryByTestId, queryByRole } = render(
        <TestComponent
          salaryRequestMock={{ newStaffSpouse }}
          hcmSpouse={{ salaryRequestEligible: false }}
        />,
      );

      expect(await findByTestId('current-mha-staff')).toBeInTheDocument();
      expect(queryByTestId('current-mha-spouse')).not.toBeInTheDocument();
      expect(
        queryByRole('heading', { name: 'Jane', level: 6 }),
      ).not.toBeInTheDocument();
    });

    it("shows no note about the spouse's MHA eligibility", async () => {
      const { findByTestId, queryByTestId, queryByText } = render(
        <TestComponent
          salaryRequestMock={{ newStaffSpouse }}
          hcmSpouse={{
            salaryRequestEligible: false,
            mhaBoardApproval: {
              mhaEligibility: false,
              ineligibilityReasonCode:
                MinistersHousingIneligibilityReasonEnum.MissingBoardApprovedOnDate,
            },
            mhaRequest: {
              currentApprovedOverallAmount: 0,
              boardApprovedOverallAmount: 0,
            },
          }}
        />,
      );

      expect(await findByTestId('current-mha-staff')).toBeInTheDocument();
      expect(queryByText('Ineligible')).not.toBeInTheDocument();
      expect(queryByTestId('no-mha-submit-message')).not.toBeInTheDocument();
    });
  });
});
