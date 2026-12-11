import React from 'react';
import { render, within } from '@testing-library/react';
import {
  desktopWidth,
  getStyleAtWidth,
  phoneWidth,
} from '__tests__/util/styleAtWidth';
import { SalaryRequestPayOption } from 'src/graphql/types.generated';
import {
  NsHcmLoaded,
  NsSalaryCalculatorTestWrapper,
  NsSalaryCalculatorTestWrapperProps,
  averyCalculations,
  jordanCalculations,
} from '../NsSalaryCalculatorTestWrapper';
import { NsPayStep } from '../Pay/NsPayStep';
import { NsSalaryLinesStep } from './NsSalaryLinesStep';

const renderStep = (
  step: React.ReactElement,
  props: NsSalaryCalculatorTestWrapperProps = {},
) =>
  render(
    <NsSalaryCalculatorTestWrapper {...props}>
      <NsHcmLoaded />
      {step}
    </NsSalaryCalculatorTestWrapper>,
  );

/** The amount cells of a row, one per joining person */
const amounts = (row: HTMLElement) =>
  within(row)
    .getAllByRole('cell')
    .slice(1)
    .map((cell) => cell.textContent);

const partialRequest = (tempSalary: number | null) => ({
  payOption: SalaryRequestPayOption.Partial,
  partialSalary: tempSalary,
  newStaffCalculations: {
    ...averyCalculations,
    tempSalary,
    tempSeca: tempSalary && 4400,
    tempWithSeca: tempSalary && 24400,
    tempGross: tempSalary && 26236.56,
  },
});

describe('NsLinesTable', () => {
  it('shows one amount column for a single person', async () => {
    const { findByText, getAllByRole } = renderStep(<NsSalaryLinesStep />);
    await findByText('HCM loaded');

    expect(
      getAllByRole('columnheader').map((header) => header.textContent),
    ).toEqual(['Line', 'Avery']);
  });

  it('shows a column per joining person and leaves out a senior spouse', async () => {
    const joining = renderStep(<NsSalaryLinesStep />, { household: 'joining' });
    await joining.findByText('HCM loaded');
    expect(
      joining.getAllByRole('columnheader').map((header) => header.textContent),
    ).toEqual(['Line', 'Avery', 'Jordan']);
    joining.unmount();

    const senior = renderStep(<NsSalaryLinesStep />, { household: 'senior' });
    await senior.findByText('HCM loaded');
    expect(
      senior.getAllByRole('columnheader').map((header) => header.textContent),
    ).toEqual(['Line', 'Avery']);
    expect(senior.queryByText(/Sam/)).not.toBeInTheDocument();
  });

  it('puts each line number in front of its label and shows whole dollars', async () => {
    const { findByText, getByRole } = renderStep(<NsSalaryLinesStep />);
    await findByText('HCM loaded');

    const line10 = getByRole('row', {
      name: /^10 Maximum Allowable Salary \(CAP\)/,
    });
    expect(amounts(line10)).toEqual(['$69,348']);
    expect(
      amounts(getByRole('row', { name: /^15 Gross Salary Line 13/ })),
    ).toEqual(['$56,115']);
    expect(amounts(getByRole('row', { name: /^11 Salary/ }))).toEqual([
      '$42,776',
    ]);
  });

  it('labels the multiplier, location, SECA and 403(b) lines', async () => {
    const { findByText, getByRole } = renderStep(<NsSalaryLinesStep />);
    await findByText('HCM loaded');

    expect(amounts(getByRole('row', { name: /^2 Additional Salary/ }))).toEqual(
      ['1.4'],
    );
    expect(
      amounts(getByRole('row', { name: /^Base x Individual Multiplier/ })),
    ).toEqual(['$11,800']);
    expect(
      amounts(getByRole('row', { name: /^Philadelphia, PA \(0\.28\)/ })),
    ).toEqual(['$11,564']);
    expect(
      amounts(getByRole('row', { name: /^7 SECA, other taxes, Line 6 x 22%/ })),
    ).toEqual(['$11,630']);
    expect(amounts(getByRole('row', { name: /^9 403\(b\)/ }))).toEqual(['7%']);
    expect(
      amounts(getByRole('row', { name: /^Salary Cap \(lesser of Line 15/ })),
    ).toEqual(['$56,115']);
  });

  it("shows each person's own 403(b) rate on line 14 and the standard rate on line 9", async () => {
    const { findByText, getByRole } = renderStep(<NsSalaryLinesStep />, {
      household: 'joining',
    });
    await findByText('HCM loaded');

    expect(amounts(getByRole('row', { name: /^9 403\(b\)/ }))).toEqual([
      '7%',
      '7%',
    ]);
    expect(amounts(getByRole('row', { name: /^14 403\(b\)/ }))).toEqual([
      '7%',
      '10%',
    ]);
  });

  it('shows a dash for lines 16 to 20 before a partial salary is saved', async () => {
    const { findByText, getByRole } = renderStep(<NsPayStep />, {
      request: partialRequest(null),
    });
    await findByText('HCM loaded');

    ['16', '17', '18', '20'].forEach((line) =>
      expect(
        amounts(getByRole('row', { name: new RegExp(`^${line} `) })),
      ).toEqual(['—']),
    );
  });

  it('shows the saved lines 16 to 20 in whole dollars', async () => {
    const { findByText, getByRole } = renderStep(<NsPayStep />, {
      request: partialRequest(20000),
    });
    await findByText('HCM loaded');

    expect(
      amounts(getByRole('row', { name: /^17 SECA, Line 16 x 22%/ })),
    ).toEqual(['$4,400']);
    expect(amounts(getByRole('row', { name: /^18 / }))).toEqual(['$24,400']);
    expect(amounts(getByRole('row', { name: /^19 / }))).toEqual(['7%']);
    expect(amounts(getByRole('row', { name: /^20 / }))).toEqual(['$26,237']);
  });

  it("uses each person's own 403(b) rate on line 19", async () => {
    const { findByText, getAllByRole } = renderStep(<NsPayStep />, {
      household: 'joining',
      request: {
        payOption: SalaryRequestPayOption.Partial,
        spousePayOption: SalaryRequestPayOption.Partial,
        spouseNewStaffCalculations: {
          ...jordanCalculations,
          capPercentage403b: 0.07,
        },
      },
    });
    await findByText('HCM loaded');

    // Each person's partial lines sit under their own pay choice
    expect(getAllByRole('row', { name: /^19 / }).map(amounts)).toEqual([
      ['7%'],
      ['10%'],
    ]);
  });

  describe('layout', () => {
    it('keeps the label column at half the width at every screen size', async () => {
      const { findByText, getByRole } = renderStep(<NsSalaryLinesStep />, {
        household: 'joining',
      });
      await findByText('HCM loaded');

      const labelHeader = getByRole('columnheader', { name: 'Line' });
      expect(getStyleAtWidth(labelHeader, 'width', phoneWidth)).toBe('50%');
      expect(getStyleAtWidth(labelHeader, 'width', desktopWidth)).toBe('50%');
      expect(
        getStyleAtWidth(getByRole('table'), 'table-layout', phoneWidth),
      ).toBe('fixed');
    });

    it('never wraps an amount and lets long labels wrap', async () => {
      const { findByText, getByRole } = renderStep(<NsSalaryLinesStep />, {
        household: 'joining',
      });
      await findByText('HCM loaded');

      const [label, ...amountCells] = within(
        getByRole('row', { name: /^10 Maximum Allowable Salary/ }),
      ).getAllByRole('cell');
      amountCells.forEach((cell) =>
        expect(getStyleAtWidth(cell, 'white-space', phoneWidth)).toBe('nowrap'),
      );
      expect(getStyleAtWidth(label, 'white-space', phoneWidth)).not.toBe(
        'nowrap',
      );
      expect(getByRole('columnheader', { name: 'Jordan' })).toHaveStyle({
        whiteSpace: 'nowrap',
      });
    });

    it("puts each partial input in its own person's section", async () => {
      const { findByText, getByRole } = renderStep(<NsPayStep />, {
        household: 'joining',
        request: {
          payOption: SalaryRequestPayOption.Partial,
          spousePayOption: SalaryRequestPayOption.Partial,
        },
      });
      await findByText('HCM loaded');

      const avery = getByRole('spinbutton', {
        name: "Avery's partial salary (line 16)",
      });
      const jordan = getByRole('spinbutton', {
        name: "Jordan's partial salary (line 16)",
      });
      expect(avery.closest('section')).not.toBe(jordan.closest('section'));
      expect(avery.closest('section')).toHaveAccessibleName('Avery');
      expect(jordan.closest('section')).toHaveAccessibleName('Jordan');
    });
  });
});
