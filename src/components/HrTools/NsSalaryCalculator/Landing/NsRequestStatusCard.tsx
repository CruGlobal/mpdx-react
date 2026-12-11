import Link from 'next/link';
import React from 'react';
import { PriceCheckSharp, Print } from '@mui/icons-material';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  IconButton,
  Typography,
} from '@mui/material';
import { TFunction } from 'i18next';
import { DateTime } from 'luxon';
import { useTranslation } from 'react-i18next';
import {
  SalaryRequestPayOption,
  SalaryRequestStatusEnum,
} from 'src/graphql/types.generated';
import { useAccountListId } from 'src/hooks/useAccountListId';
import { useLocale } from 'src/hooks/useLocale';
import { dateFormat } from 'src/lib/intlFormat';
import { NsSalaryLandingQuery } from './NsSalaryLanding.generated';

type LandingRequest = NonNullable<NsSalaryLandingQuery['latestSalaryRequest']>;

interface NsRequestStatusCardProps {
  request: LandingRequest;
}

const statusLabel = (
  t: TFunction,
  status: SalaryRequestStatusEnum,
): string | null => {
  switch (status) {
    case SalaryRequestStatusEnum.Pending:
      return t('Pending');
    case SalaryRequestStatusEnum.Approved:
      return t('Approved');
    case SalaryRequestStatusEnum.ActionRequired:
      return t('Action Required');
    default:
      return null;
  }
};

const payOptionLabel = (
  t: TFunction,
  payOption: SalaryRequestPayOption | null | undefined,
): string | null => {
  switch (payOption) {
    case SalaryRequestPayOption.Full:
      return t('Full Pay');
    case SalaryRequestPayOption.Partial:
      return t('Partial Pay');
    case SalaryRequestPayOption.Delayed:
      return t('Delayed Payroll');
    default:
      return null;
  }
};

interface DetailProps {
  label: string;
  value: string | null;
}

const Detail: React.FC<DetailProps> = ({ label, value }) =>
  value ? (
    <Box>
      <Typography variant="body2" color="textSecondary">
        {label}
      </Typography>
      <Typography variant="body1">{value}</Typography>
    </Box>
  ) : null;

/** A sent new staff salary request: its status, when it was sent and the pay choice. */
export const NsRequestStatusCard: React.FC<NsRequestStatusCardProps> = ({
  request,
}) => {
  const { t } = useTranslation();
  const locale = useLocale();
  const accountListId = useAccountListId();

  const requestHref = `/accountLists/${accountListId}/hrTools/nsSalaryCalculator/${request.id}`;
  const sentOn = request.submittedAt
    ? dateFormat(DateTime.fromISO(request.submittedAt), locale)
    : null;

  return (
    <Card sx={{ marginBlock: 3 }}>
      <CardHeader
        avatar={
          <Avatar sx={{ bgcolor: 'orange.main' }}>
            <PriceCheckSharp sx={{ color: 'white.main' }} />
          </Avatar>
        }
        title={t('New Staff Salary Request')}
        titleTypographyProps={{ variant: 'h6' }}
        action={
          <IconButton
            aria-label={t('Print')}
            component={Link}
            href={`${requestHref}?mode=view&print=true`}
          >
            <Print />
          </IconButton>
        }
      />
      <CardContent
        sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 0 }}
      >
        <Detail label={t('Status')} value={statusLabel(t, request.status)} />
        <Detail label={t('Sent')} value={sentOn} />
        <Detail
          label={t('Pay choice')}
          value={payOptionLabel(t, request.payOption)}
        />
        {/* A joining spouse makes their own choice; nobody else has one */}
        <Detail
          label={t('Spouse pay choice')}
          value={payOptionLabel(t, request.spousePayOption)}
        />
      </CardContent>
      <CardActions sx={{ px: 2, pb: 2, gap: 1 }}>
        <Button
          variant="contained"
          color="primary"
          component={Link}
          href={`${requestHref}?mode=view`}
        >
          {t('View Request')}
        </Button>
        {request.status === SalaryRequestStatusEnum.ActionRequired && (
          <Button
            variant="outlined"
            color="primary"
            component={Link}
            href={requestHref}
          >
            {t('Edit Request')}
          </Button>
        )}
      </CardActions>
    </Card>
  );
};
