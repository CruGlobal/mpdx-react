import React from 'react';
import { SummaryStep } from 'src/components/HrTools/SalaryCalculator/Summary/Summary';
import { YourInformationStep } from 'src/components/HrTools/SalaryCalculator/YourInformation/YourInformation';
import { forcedDelayed, notHiredYet, renderStep } from './seniorSpouseSetup';

describe('MPDX-10467 Your Information and Summary with a new staff spouse', () => {
  describe('AC8: what does not apply to the spouse yet', () => {
    it('shows the spouse MHA field for an ordinary couple (control)', async () => {
      const { findAllByRole } = renderStep(<YourInformationStep />, {
        newStaffSpouse: null,
      });

      expect(
        await findAllByRole('textbox', { name: /New Requested/ }),
      ).toHaveLength(2);
    });

    it('shows the spouse but no spouse MHA field for a new staff spouse', async () => {
      const { findByText, findAllByRole } = renderStep(<YourInformationStep />);

      // The spouse is on the form (their 403(b) column shows)...
      expect(await findByText(/6\.25\s?%/)).toBeInTheDocument();
      // ...but only the senior's MHA field shows
      expect(
        await findAllByRole('textbox', { name: /New Requested/ }),
      ).toHaveLength(1);
    });

    it("shows the spouse's 403(b) as the rate the calculation uses, read-only", async () => {
      const { findByText, queryByText, queryAllByRole } = renderStep(
        <YourInformationStep />,
      );

      expect(await findByText(/6\.25\s?%/)).toBeInTheDocument();
      // The HCM rate (7%) is not the spouse's rate on this form
      expect(queryByText(/^7(\.0+)?\s?%$/)).not.toBeInTheDocument();
      expect(
        queryAllByRole('textbox', { name: /403\(b\)|Contribution/i }),
      ).toHaveLength(0);
    });
  });

  describe("AC10: the summary shows the spouse's choice", () => {
    it('shows Partial Pay and the partial amount', async () => {
      const { findByText, getAllByText } = renderStep(<SummaryStep />, {
        newStaffSpouse: { ...notHiredYet, payOption: 'PARTIAL', salary: 20000 },
        salaryRequest: { spousePartialSalary: 20000, spouseSalary: 20000 },
      });

      expect(await findByText(/Partial Pay/)).toBeInTheDocument();
      expect(getAllByText(/\$20,000\.00/).length).toBeGreaterThan(0);
    });

    it("shows Full Pay and the spouse's 403(b) rate from the calculation", async () => {
      const { findByText, queryByText } = renderStep(<SummaryStep />);

      expect(await findByText(/Full Pay/)).toBeInTheDocument();
      expect(await findByText(/6\.25\s?%/)).toBeInTheDocument();
      expect(queryByText(/^7(\.0+)?\s?%$/)).not.toBeInTheDocument();
    });

    it('shows Delayed Payroll and the household as single (no spouse column)', async () => {
      const { findByText, queryByText, queryAllByRole } = renderStep(
        <SummaryStep />,
        { newStaffSpouse: forcedDelayed },
      );

      expect(await findByText(/Delayed Payroll/)).toBeInTheDocument();
      expect(queryByText('$42,000.00')).not.toBeInTheDocument();
      expect(queryAllByRole('columnheader', { name: /Jane/ })).toHaveLength(0);
    });
  });
});
