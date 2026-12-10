import React, {
  ReactElement,
  ReactNode,
  useCallback,
  useMemo,
  useState,
} from 'react';
import { useApolloClient } from '@apollo/client';
import {
  Box,
  Button,
  ButtonProps,
  Link,
  TextField,
  Typography,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { Formik } from 'formik';
import { useSnackbar } from 'notistack';
import { useTranslation } from 'react-i18next';
import { OrganizationAutocomplete } from 'src/components/Shared/Autocomplete/OrganizationAutocomplete/OrganizationAutocomplete';
import { FieldWrapper } from 'src/components/Shared/Forms/FieldWrapper';
import { PaddedBox } from 'src/components/Shared/styledComponents/PaddedBox';
import { Organization } from 'src/graphql/types.generated';
import { signOutAndClear } from 'src/lib/clearSessionData';
import { getAppName } from 'src/lib/getAppName';
import { articles } from 'src/lib/helpjuice';
import theme from 'src/theme';
import { useOauthUrl } from '../useOauthUrl';
import {
  OrganizationTypesEnum,
  getOrganizationType,
} from './OrganizationAccordion';
import {
  useCreateOrganizationAccountMutation,
  useGetOrganizationsQuery,
} from './Organizations.generated';
import { OrganizationFormikSchema, OrganizationSchema } from './schema';

interface ConnectOrganizationProps {
  onDone: () => void;
  ButtonContainer?: React.FC<{ children: ReactNode }>;
  CancelButton?: React.FC<ButtonProps>;
  ConnectButton?: React.FC<ButtonProps>;
  ContentContainer?: React.FC<{ children: ReactNode }>;
}

const NO_MINISTRY_ACCESS = 'NO_MINISTRY_ACCESS';
const ACCESS_CHECK_FAILED = 'ACCESS_CHECK_FAILED';
const CRU_USA_API_CLASS = 'Siebel';

type CruUsaCheck = 'noAccess' | 'checkFailed' | null;

const StyledForm = styled('form')({ width: '100%' });

const WarningBox = styled(Box)({
  padding: '15px',
  background: theme.palette.mpdxYellow.main,
  maxWidth: 'calc(100% - 20px)',
  margin: '10px auto 0',
});

const StyledTypography = styled(Typography)({
  marginTop: '10px',
  color: theme.palette.mpdxYellow.dark,
});

export const ConnectOrganization: React.FC<ConnectOrganizationProps> = ({
  onDone,
  ButtonContainer = Box,
  CancelButton = Button,
  ConnectButton = Button,
  ContentContainer = Box,
}) => {
  const { t } = useTranslation();
  const { enqueueSnackbar } = useSnackbar();
  const appName = getAppName();
  const client = useApolloClient();
  const [organizationType, setOrganizationType] =
    useState<OrganizationTypesEnum>();
  const [selectedOrg, setSelectedOrg] = useState('');
  const [isCruUsa, setIsCruUsa] = useState(false);
  const [cruUsaCheck, setCruUsaCheck] = useState<CruUsaCheck>(null);

  const [createOrganizationAccount] = useCreateOrganizationAccountMutation();
  const { data: organizations, loading } = useGetOrganizationsQuery();

  const { getOrganizationOauthUrl: getOauthUrl } = useOauthUrl();

  const onSubmit = async (attributes: Partial<OrganizationFormikSchema>) => {
    if (!attributes?.selectedOrganization) {
      return;
    }
    const { apiClass, oauth, id } = attributes.selectedOrganization;
    const type = getOrganizationType(apiClass, oauth);

    if (type === OrganizationTypesEnum.OAUTH) {
      enqueueSnackbar(
        t('Redirecting you to complete authentication to connect.'),
        { variant: 'success' },
      );
      window.location.href = getOauthUrl(id);
      return;
    }

    const createAccountAttributes: {
      organizationId: string;
      password?: string;
      username?: string;
    } = {
      organizationId: id,
    };
    // Only the org type that shows the credential fields may send them.
    if (type === OrganizationTypesEnum.LOGIN) {
      if (attributes.password) {
        createAccountAttributes.password = attributes.password;
      }
      if (attributes.username) {
        createAccountAttributes.username = attributes.username;
      }
    }

    const cruUsa = apiClass === CRU_USA_API_CLASS;
    if (cruUsa) {
      setCruUsaCheck(null);
    }

    await createOrganizationAccount({
      variables: {
        input: {
          attributes: createAccountAttributes,
        },
      },
      // A rejected username/password is guidance this form already renders
      // itself below, not an application failure, so only that code skips the
      // global toast + Datadog report; any other error still toasts and
      // reaches monitoring.
      context: { suppressErrorCodes: ['INVALID'] },
      refetchQueries: ['GetUsersOrganizationsAccounts'],
      ...(cruUsa && {
        context: {
          suppressErrorCodes: [NO_MINISTRY_ACCESS, ACCESS_CHECK_FAILED],
        },
      }),
      onError: (error) => {
        if (cruUsa) {
          setCruUsaCheck(
            error.graphQLErrors.some(
              ({ extensions }) => extensions?.code === NO_MINISTRY_ACCESS,
            )
              ? 'noAccess'
              : 'checkFailed',
          );
          return;
        }
        enqueueSnackbar(t('Invalid username or password.'), {
          variant: 'error',
        });
      },
      onCompleted: () => {
        enqueueSnackbar(
          t('{{appName}} added your organization account', { appName }),
          {
            variant: 'success',
          },
        );
        onDone();
      },
    });
  };

  const donationServicesEmailLink = useMemo(
    () =>
      `mailto:${
        process.env.DONATION_SERVICES_EMAIL
      }?subject=Request+access+to+ministry+organization&body=${encodeURIComponent(
        'Dear Donation Services,\n\nI hope this message finds you well. I would like to request that my MPDX account be linked to the following organization:' +
          `\n\nOrganization name: ${selectedOrg}` +
          '\n\nThank you for your assistance,\n\n',
      )}`,
    [selectedOrg],
  );

  const focusOnOrganization = useCallback((ref) => {
    ref?.focus();
  }, []);

  return (
    <Formik
      initialValues={{
        selectedOrganization: undefined,
        username: '',
        password: '',
      }}
      validationSchema={OrganizationSchema}
      validateOnMount
      onSubmit={onSubmit}
    >
      {({
        values: { selectedOrganization, username, password },
        handleChange,
        handleSubmit,
        setFieldValue,
        validateForm,
        isSubmitting,
        isValid,
      }): ReactElement => (
        <StyledForm onSubmit={handleSubmit}>
          <ContentContainer>
            <OrganizationAutocomplete
              disabled={isSubmitting}
              autoHighlight
              fullWidth
              loading={loading}
              value={selectedOrganization}
              organizations={
                organizations?.organizations?.filter(
                  (organization) => !organization?.disableNewUsers,
                ) ?? []
              }
              onChange={(_, value) => {
                const org = value as Organization;
                setOrganizationType(
                  getOrganizationType(org?.apiClass, org?.oauth),
                );
                setSelectedOrg(org?.name ?? '');
                setIsCruUsa(org?.apiClass === CRU_USA_API_CLASS);
                setCruUsaCheck(null);
                // Credentials belong to the org they were typed for. Validate once with the new
                // values: each validating setFieldValue would check the last render's values.
                setFieldValue('username', '', false);
                setFieldValue('password', '', false);
                setFieldValue('selectedOrganization', value, false);
                validateForm({
                  selectedOrganization: value,
                  username: '',
                  password: '',
                });
              }}
              textFieldFocusRef={focusOnOrganization}
            />
            {!selectedOrganization &&
              articles.HELP_URL_SETUP_FIND_ORGANIZATION && (
                <Button
                  href={articles.HELP_URL_SETUP_FIND_ORGANIZATION}
                  target="_blank"
                >
                  {t("Can't find your organization?")}
                </Button>
              )}
            {organizationType === OrganizationTypesEnum.MINISTRY && (
              <WarningBox>
                <Typography
                  variant="h6"
                  color={theme.palette.mpdxYellow.contrastText}
                >
                  {t('You must log into {{appName}} with your ministry email', {
                    appName,
                  })}
                </Typography>
                <StyledTypography>
                  {t(
                    'This organization requires you to log into {{appName}} with your ministry email to access it.',
                    { appName },
                  )}
                  <ol
                    style={{
                      paddingLeft: '15px',
                    }}
                  >
                    <li>
                      <Link
                        onClick={async () => {
                          await signOutAndClear(client, {
                            callbackUrl: 'signOut',
                          });
                        }}
                      >
                        {t('Click here to log out of {{appName}}', {
                          appName,
                        })}
                      </Link>
                      {t(
                        ' so you can log back in with your official ministry email.',
                      )}
                    </li>
                  </ol>
                </StyledTypography>
                {!isCruUsa ? (
                  <StyledTypography fontStyle="italic">
                    {t(
                      "If you are already logged in using your ministry account, you'll need to ",
                    )}
                    <Link href={donationServicesEmailLink} target="_blank">
                      {t(
                        'contact your donation services team to request access.',
                      )}
                    </Link>{' '}
                    {t(
                      "Once this is done you'll need to wait 24 hours for {{appName}} to sync your data.",
                      { appName },
                    )}
                  </StyledTypography>
                ) : cruUsaCheck === 'noAccess' ? (
                  <StyledTypography fontStyle="italic" role="alert">
                    {t(
                      "We checked and you don't have access to this organization yet.",
                    )}{' '}
                    <Link href={donationServicesEmailLink} target="_blank">
                      {t('Ask your donation services team for access.')}
                    </Link>{' '}
                    {t(
                      "Once they've given it, come back and press Connect again.",
                    )}
                  </StyledTypography>
                ) : cruUsaCheck === 'checkFailed' ? (
                  <StyledTypography fontStyle="italic" role="alert">
                    {t(
                      "We couldn't finish checking your access because of a problem on our end. Please press Connect again later.",
                    )}
                  </StyledTypography>
                ) : (
                  <StyledTypography fontStyle="italic">
                    {t(
                      "If you are already logged in with your ministry email, press Connect and we'll check your access.",
                    )}
                  </StyledTypography>
                )}
              </WarningBox>
            )}
            {organizationType === OrganizationTypesEnum.OAUTH && (
              <WarningBox>
                <Typography color={theme.palette.mpdxYellow.contrastText}>
                  {t(
                    "You will be taken to your organization's donation services system to grant {{appName}} permission to access your donation data.",
                    { appName },
                  )}
                </Typography>
              </WarningBox>
            )}
            {organizationType === OrganizationTypesEnum.LOGIN && (
              <>
                <PaddedBox marginTop={4}>
                  <FieldWrapper>
                    <TextField
                      required
                      id="username"
                      label={t('Username')}
                      value={username}
                      disabled={isSubmitting}
                      autoFocus
                      onChange={handleChange('username')}
                    />
                  </FieldWrapper>
                </PaddedBox>
                <PaddedBox marginTop={2}>
                  <FieldWrapper>
                    <TextField
                      required
                      id="password"
                      label={t('Password')}
                      type="password"
                      value={password}
                      disabled={isSubmitting}
                      onChange={handleChange('password')}
                      inputProps={{
                        'data-testid': 'passwordInput',
                      }}
                    />
                  </FieldWrapper>
                </PaddedBox>
              </>
            )}
          </ContentContainer>
          <ButtonContainer>
            <CancelButton onClick={onDone} disabled={isSubmitting}>
              {t('Cancel')}
            </CancelButton>
            <ConnectButton
              type="submit"
              disabled={
                !isValid ||
                isSubmitting ||
                (organizationType === OrganizationTypesEnum.MINISTRY &&
                  !isCruUsa)
              }
            >
              {organizationType === OrganizationTypesEnum.OAUTH || isCruUsa
                ? t('Connect')
                : t('Add Account')}
            </ConnectButton>
          </ButtonContainer>
        </StyledForm>
      )}
    </Formik>
  );
};
