import React from 'react';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { Box, Typography } from '@mui/material';
import { SxProps, Theme, styled } from '@mui/material/styles';
import { visuallyHidden } from '@mui/utils';
import { useTranslation } from 'react-i18next';

const CountBadge = styled(Box)(({ theme }) => ({
  backgroundColor: theme.palette.progressBarYellow.main,
  color: theme.palette.mpdxGrayDark.main,
  borderRadius: '10px',
  padding: '3px 7px',
  fontSize: '12px',
  fontWeight: 700,
  lineHeight: 1,
}));

// Phones get plain tabs: just the title and badge
const hideOnPhone = { xs: 'none', sm: 'flex' };

interface MailingAddressesTabLabelProps {
  icon: React.ReactNode;
  iconBackground: string;
  title: string;
  description: string;
  count?: number;
  selected: boolean;
}

export const MailingAddressesTabLabel: React.FC<
  MailingAddressesTabLabelProps
> = ({ icon, iconBackground, title, description, count, selected }) => {
  const { t } = useTranslation();

  return (
    <Box display="flex" alignItems="center" gap={2} width="100%">
      <Box
        aria-hidden
        sx={{
          display: hideOnPhone,
          width: 44,
          height: 44,
          flex: '0 0 auto',
          borderRadius: '50%',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: iconBackground,
        }}
      >
        {icon}
      </Box>
      <Box flex={1} display="flex" flexDirection="column" gap={0.25}>
        <Box display="flex" alignItems="center" gap={1}>
          <Typography
            component="span"
            fontWeight="bold"
            fontSize={{ xs: 16, sm: 19 }}
            color={selected ? 'mpdxBlue.main' : 'text.primary'}
          >
            {title}
          </Typography>
          {!!count && (
            <>
              <CountBadge data-testid="toConfirmCount" aria-hidden>
                {count < 100 ? count : '99+'}
              </CountBadge>
              <Box component="span" sx={visuallyHidden as SxProps<Theme>}>
                {t('{{count}} to confirm', { count })}
              </Box>
            </>
          )}
        </Box>
        <Typography
          component="span"
          fontSize={15}
          color="text.secondary"
          sx={{ display: { xs: 'none', sm: 'block' } }}
        >
          {description}
        </Typography>
      </Box>
      {!selected && (
        <ChevronRightIcon
          aria-hidden
          sx={{ display: hideOnPhone, color: 'mpdxBlue.main', fontSize: 28 }}
        />
      )}
    </Box>
  );
};
