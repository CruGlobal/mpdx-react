import React from 'react';
import { Box, Link } from '@mui/material';
import { createPortal } from 'react-dom';
import { Trans, useTranslation } from 'react-i18next';

export const OpenStreetMapCredit: React.FC = () => {
  const { t } = useTranslation();

  return (
    <Box
      sx={{
        fontFamily: 'Roboto, Arial, sans-serif',
        fontSize: 10,
        lineHeight: '14px',
        px: '6px',
        color: 'black',
        backgroundColor: 'rgba(255, 255, 255, 0.7)',
        whiteSpace: 'nowrap',
      }}
    >
      <Trans t={t}>
        Geodata ©{' '}
        <Link
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          color="inherit"
          sx={{
            '&:focus-visible': {
              outline: '2px solid currentColor',
              outlineOffset: '1px',
            },
          }}
        >
          OpenStreetMap contributors
        </Link>
      </Trans>
    </Box>
  );
};

export const OpenStreetMapCreditControl: React.FC<{
  container: HTMLElement | null;
}> = ({ container }) =>
  container ? createPortal(<OpenStreetMapCredit />, container) : null;
