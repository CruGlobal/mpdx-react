import { DataGrid } from '@mui/x-data-grid';
import { render, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  SupportItemBreakdownRow,
  buildSupportItemBreakdownColumns,
} from 'src/components/HrTools/PdsGoalCalculator/SupportItem/supportItemBreakdown';
import i18n from 'src/lib/i18n';

// MPDX-10437: the PDS Goal Calculator Support Item breakdown's info icon shows
// one tooltip (no SVG <title>) and keeps its screen reader name.

const tooltipText =
  'To change this amount, update the Reimbursable Expenses step';

const rows: SupportItemBreakdownRow[] = [
  {
    id: 'reimbursable-expenses',
    category: 'Reimbursable Expenses',
    amount: 300,
    format: 'currency',
    tooltip: tooltipText,
  },
  {
    id: 'hours-per-week',
    category: 'Hours per Week',
    amount: 40,
    format: 'number',
  },
];

const renderBreakdown = () =>
  render(
    <div style={{ height: 500 }}>
      <DataGrid
        rows={rows}
        columns={buildSupportItemBreakdownColumns('en-US', i18n.t)}
        hideFooter
        disableVirtualization
      />
    </div>,
  );

const rowFor = (utils: ReturnType<typeof render>, category: string) => {
  const row = utils.getByText(category).closest('[role="row"]');
  if (!(row instanceof HTMLElement)) {
    throw new Error(`No row for ${category}`);
  }
  return row;
};

describe('MPDX-10437 Support Item breakdown info icon', () => {
  it('AC1: has no SVG <title>, so the browser shows no native tooltip', () => {
    const utils = renderBreakdown();
    const icon = utils.getByRole('img', { name: tooltipText });

    expect(icon.querySelector('title')).toBeNull();
    expect(
      rowFor(utils, 'Reimbursable Expenses').querySelector('svg title'),
    ).toBeNull();
    // A title attribute draws a native tooltip too
    expect(icon).not.toHaveAttribute('title');
    expect(
      rowFor(utils, 'Reimbursable Expenses').querySelector('[title]'),
    ).toBeNull();
  });

  it('AC2: is named by the tooltip text and shows one tooltip on hover', async () => {
    const utils = renderBreakdown();
    const icon = utils.getByRole('img', { name: tooltipText });

    expect(icon).toHaveAttribute('aria-label', tooltipText);
    expect(icon).not.toHaveAttribute('aria-hidden', 'true');

    userEvent.hover(icon);

    const tooltip = await utils.findByRole('tooltip');
    expect(tooltip).toHaveTextContent(tooltipText);
    expect(utils.getAllByRole('tooltip')).toHaveLength(1);
  });

  it('AC3: shows no info icon for a category with no tooltip', () => {
    const utils = renderBreakdown();

    expect(
      within(rowFor(utils, 'Hours per Week')).queryAllByRole('img'),
    ).toHaveLength(0);
    expect(rowFor(utils, 'Hours per Week').querySelector('svg')).toBeNull();
  });
});
