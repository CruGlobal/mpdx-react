import Link from 'next/link';
import { useRouter } from 'next/router';
import React, { useState } from 'react';
import { Delete } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  IconButton,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useDeleteSalaryCalculationMutation } from 'src/components/HrTools/SalaryCalculator/Shared/DeleteSalaryCalculation.generated';
import { SubmitModal } from 'src/components/HrTools/Shared/CalculationReports/SubmitModal/SubmitModal';
import Loading from 'src/components/Loading/Loading';
import { LoadErrorAlert } from 'src/components/Shared/LoadErrorAlert/LoadErrorAlert';
import { useGetUserQuery } from 'src/components/User/GetUser.generated';
import {
  SalaryRequestFormType,
  SalaryRequestStatusEnum,
} from 'src/graphql/types.generated';
import { useAccountListId } from 'src/hooks/useAccountListId';
import { NsRequestStatusCard } from './NsRequestStatusCard';
import {
  NsSalaryLandingDocument,
  NsSalaryLandingQuery,
  useCreateNsSalaryCalculationMutation,
  useNsSalaryLandingQuery,
} from './NsSalaryLanding.generated';

/** The API refuses Start with this code and a message the landing shows itself. */
const INELIGIBLE_CODE = 'NEW_STAFF_SALARY_REQUEST_INELIGIBLE';

type LandingRequest = NonNullable<NsSalaryLandingQuery['latestSalaryRequest']>;

const requestHref = (accountListId: string | undefined, requestId: string) =>
  `/accountLists/${accountListId}/hrTools/nsSalaryCalculator/${requestId}`;

/** Creates a new staff request and opens it, keeping a refusal's message for the landing. */
const useStartRequest = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const accountListId = useAccountListId();
  const [createRequest, { loading: starting }] =
    useCreateNsSalaryCalculationMutation();
  const [startError, setStartError] = useState<string | null>(null);

  const startRequest = async () => {
    setStartError(null);
    try {
      const { data } = await createRequest({
        context: { suppressErrorCodes: [INELIGIBLE_CODE] },
      });
      const requestId = data?.createSalaryRequest?.salaryRequest.id;
      if (requestId) {
        router.push(requestHref(accountListId, requestId));
      }
    } catch (error) {
      setStartError(
        error instanceof Error && error.message
          ? error.message
          : t('Your salary request could not be started.'),
      );
    }
  };

  return { startRequest, starting, startError };
};

const StartRequest: React.FC = () => {
  const { t } = useTranslation();
  const { startRequest, starting, startError } = useStartRequest();

  return (
    <>
      {startError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {startError}
        </Alert>
      )}
      <Button
        variant="contained"
        color="primary"
        onClick={startRequest}
        disabled={starting}
        aria-busy={starting}
        startIcon={
          starting ? <CircularProgress size={20} color="inherit" /> : undefined
        }
      >
        {t('Start Salary Request')}
      </Button>
    </>
  );
};

interface DraftActionsProps {
  request: LandingRequest;
}

const DraftActions: React.FC<DraftActionsProps> = ({ request }) => {
  const { t } = useTranslation();
  const accountListId = useAccountListId();
  const [deleteRequest, { loading: deleting }] =
    useDeleteSalaryCalculationMutation();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const handleDelete = async () => {
    try {
      await deleteRequest({
        variables: { input: { id: request.id } },
        refetchQueries: [NsSalaryLandingDocument],
        awaitRefetchQueries: true,
      });
    } finally {
      setDeleteDialogOpen(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Button
        variant="contained"
        color="primary"
        component={Link}
        href={requestHref(accountListId, request.id)}
      >
        {t('Continue Salary Request')}
      </Button>
      <IconButton
        onClick={() => setDeleteDialogOpen(true)}
        sx={{ color: 'error.main' }}
        aria-label={t('Delete request')}
      >
        <Delete />
      </IconButton>
      {deleteDialogOpen && (
        <SubmitModal
          formTitle={t('New Staff Salary Request')}
          handleClose={() => setDeleteDialogOpen(false)}
          handleConfirm={handleDelete}
          isDiscard
          submitting={deleting}
        />
      )}
    </Box>
  );
};

interface LandingBodyProps {
  data: NsSalaryLandingQuery | undefined;
  staffAccountId: string | null | undefined;
}

/** Picks what the landing shows: why the user can't start, Start, the draft or the sent request. */
const LandingBody: React.FC<LandingBodyProps> = ({ data, staffAccountId }) => {
  const { t } = useTranslation();
  const latest = data?.latestSalaryRequest;
  // A senior staff request is not this form's request
  const request =
    latest?.requestType === SalaryRequestFormType.Senior ? null : latest;

  if (!staffAccountId) {
    return (
      <Alert severity="info">
        {t(
          'Your staff account is not set up yet, so this request cannot be sent. Please email HR@cru.org.',
        )}
      </Alert>
    );
  }
  if (!data?.newStaffGoalCalculation) {
    return (
      <Alert severity="info">
        {t('Your New Staff goal has not been sent to you yet.')}
      </Alert>
    );
  }
  if (data.newStaffGoalCalculation.spouseJoining === false) {
    return (
      <Alert severity="info">
        {t(
          'Your spouse is senior staff, so you are paid as senior staff too. For now, please email HR@cru.org to set up your first salary.',
        )}
      </Alert>
    );
  }
  if (request && request.status !== SalaryRequestStatusEnum.InProgress) {
    return <NsRequestStatusCard request={request} />;
  }

  return (
    <>
      <Typography variant="body1" paragraph>
        {t(
          'Fill out this form to choose how you are paid while you raise support. Your salary comes from your New Staff goal.',
        )}
      </Typography>
      {request ? <DraftActions request={request} /> : <StartRequest />}
    </>
  );
};

/** True while a query has no data to show yet */
const firstLoad = (loading: boolean, data: unknown): boolean =>
  loading && !data;

export const NsSalaryLanding: React.FC = () => {
  const { t } = useTranslation();
  const accountListId = useAccountListId();
  const { data: userData, loading: userLoading } = useGetUserQuery();
  const { data, loading, error, refetch } = useNsSalaryLandingQuery({
    variables: { accountListId: accountListId ?? '' },
    skip: !accountListId,
  });

  if (firstLoad(loading, data) || firstLoad(userLoading, userData)) {
    return <Loading loading />;
  }

  return (
    <Container sx={{ py: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        {t('New Staff Salary Calculation Form')}
      </Typography>
      {error ? (
        <LoadErrorAlert
          message={t(
            'Your New Staff Salary Request could not be loaded. Please try again later.',
          )}
          onRetry={() => refetch()}
        />
      ) : (
        <LandingBody
          data={data}
          staffAccountId={userData?.user.staffAccountId}
        />
      )}
    </Container>
  );
};
