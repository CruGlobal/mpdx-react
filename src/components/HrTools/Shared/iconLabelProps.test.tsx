import React from 'react';
import InfoIcon from '@mui/icons-material/Info';
import { Tooltip } from '@mui/material';
import { render } from '@testing-library/react';
import { iconLabelProps } from './iconLabelProps';

const label = 'How this amount is calculated';

describe('iconLabelProps', () => {
  it('returns an img role, aria-hidden false, and the label', () => {
    expect(iconLabelProps(label)).toEqual({
      role: 'img',
      'aria-hidden': false,
      'aria-label': label,
    });
  });

  describe('on an icon inside a Tooltip', () => {
    const renderIcon = () =>
      render(
        <Tooltip title={<span>The tooltip text</span>}>
          <InfoIcon tabIndex={0} {...iconLabelProps(label)} />
        </Tooltip>,
      );

    it('gives the icon its name', () => {
      const { getByRole } = renderIcon();

      expect(getByRole('img', { name: label })).toBeInTheDocument();
    });

    // MPDX-10437: an SVG <title> shows a second, native tooltip
    it('adds no SVG title', () => {
      const { getByRole } = renderIcon();

      expect(
        getByRole('img', { name: label }).querySelector('title'),
      ).not.toBeInTheDocument();
    });
  });
});
