import React from 'react';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GrossSalaryMarker } from './GrossSalaryMarker';

const warning =
  'Monthly Gross Salary ($2,000.00) is $500.00 below the New Staff Monthly Salary ($2,500.00)';

describe('GrossSalaryMarker', () => {
  it('is named by the warning', () => {
    const { getByRole } = render(<GrossSalaryMarker warning={warning} />);
    expect(getByRole('img', { name: warning })).toBeInTheDocument();
  });

  // MPDX-10435: an SVG <title> shows a second, native tooltip
  it('has no SVG title', () => {
    const { getByRole } = render(<GrossSalaryMarker warning={warning} />);
    expect(
      getByRole('img', { name: warning }).querySelector('title'),
    ).not.toBeInTheDocument();
  });

  it('shows the warning in a tooltip on hover', async () => {
    const { findByRole, getByRole } = render(
      <GrossSalaryMarker warning={warning} />,
    );
    userEvent.hover(getByRole('img', { name: warning }));
    expect(await findByRole('tooltip')).toHaveTextContent(warning);
  });
});
