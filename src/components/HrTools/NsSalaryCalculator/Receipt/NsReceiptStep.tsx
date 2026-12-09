import NextLink from 'next/link';
import React, { useState } from 'react';
import { Visibility } from '@mui/icons-material';
import {
  Alert,
  Button,
  ButtonBase,
  Link,
  Stack,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAccountListId } from 'src/hooks/useAccountListId';
import { NsSummaryStep } from '../Summary/NsSummaryStep';

export const NsReceiptStep: React.FC = () => {
  const { t } = useTranslation();
  const accountListId = useAccountListId();
  const [showCopy, setShowCopy] = useState(false);

  return (
    <Stack gap={4}>
      <Alert severity="success">
        <Typography variant="h6" component="p">
          {t('Your New Staff Salary Request has been sent.')}
        </Typography>
        <Typography variant="body2">
          {t('Please print a copy for your records.')}
        </Typography>
      </Alert>

      {showCopy ? (
        <NsSummaryStep readOnly />
      ) : (
        <Stack direction="row" gap={1}>
          <Visibility
            sx={(theme) => ({ color: theme.palette.mpdxGrayDark.main })}
          />
          <Link component={ButtonBase} onClick={() => setShowCopy(true)}>
            {t('View or print a copy of your New Staff Salary Request')}
          </Link>
        </Stack>
      )}

      <Button
        component={NextLink}
        variant="contained"
        color="primary"
        sx={{ alignSelf: 'flex-start' }}
        href={`/accountLists/${accountListId}/hrTools/nsSalaryCalculator`}
      >
        {t('View in Dashboard')}
      </Button>
    </Stack>
  );
};
