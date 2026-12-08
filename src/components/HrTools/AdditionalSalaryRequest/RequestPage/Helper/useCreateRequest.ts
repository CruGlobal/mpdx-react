import { useSnackbar } from 'notistack';
import { useTranslation } from 'react-i18next';
import { useCreateAdditionalSalaryRequestMutation } from '../../AdditionalSalaryRequest.generated';
import { useAdditionalSalaryRequest } from '../../Shared/AdditionalSalaryRequestContext';

/**
 * Creates a new Additional Salary Request for the user (or their spouse).
 * `createNewRequest` resolves to `true` when the request was created and to
 * `false` when it failed, after showing an error snackbar.
 */
export const useCreateRequest = () => {
  const { t } = useTranslation();
  const { enqueueSnackbar } = useSnackbar();
  const { trackMutation, user, isSpouse } = useAdditionalSalaryRequest();

  const [createRequest, { loading: creatingRequest }] =
    useCreateAdditionalSalaryRequestMutation();

  const createNewRequest = async (): Promise<boolean> => {
    try {
      await trackMutation(
        createRequest({
          variables: {
            attributes: {
              phoneNumber: user?.staffInfo?.primaryPhoneNumber,
              emailAddress: user?.staffInfo?.emailAddress,
            },
            isSpouse: isSpouse || undefined,
          },
          refetchQueries: ['AdditionalSalaryRequest'],
          awaitRefetchQueries: true,
        }),
      );
      return true;
    } catch {
      // Stay on this step so the user can try again
      enqueueSnackbar(t("We couldn't start your request. Please try again."), {
        variant: 'error',
      });
      return false;
    }
  };

  return { createNewRequest, creatingRequest };
};
