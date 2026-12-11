import { useRouter } from 'next/router';
import React, {
  Dispatch,
  SetStateAction,
  createContext,
  useCallback,
  useContext,
  useMemo,
} from 'react';
import { Box, CircularProgress } from '@mui/material';
import {
  SalaryRequestFormType,
  SalaryRequestStatusEnum,
  SalaryRequestUpdateInput,
} from 'src/graphql/types.generated';
import { useStepList } from 'src/hooks/useStepList';
import { useTrackMutation } from 'src/hooks/useTrackMutation';
import { getQueryParam } from 'src/lib/queryParam';
import { useDrawerOpenState } from '../Shared/CalculationReports/PanelLayout/useDrawerOpenState';
import { FormEnum } from '../Shared/CalculationReports/Shared/sharedTypes';
import { Steps } from '../Shared/CalculationReports/StepsList/StepsList';
import { HcmQuery, useHcmQuery } from '../Shared/HcmData/Hcm.generated';
import { useHcmUnavailable } from '../Shared/HcmData/useHcmUnavailable';
import {
  NsSalaryCalculationQuery,
  useNsSalaryCalculationQuery,
  useUpdateNsSalaryCalculationMutation,
} from './NsSalaryCalculation.generated';

export type NsSalaryRequest = NonNullable<
  NsSalaryCalculationQuery['salaryRequest']
>;

type HcmPerson = HcmQuery['hcm'][number];

/** The fields a new staff request can save. The senior-only fields are left out on purpose. */
export type NsSalaryAttributes = Pick<
  SalaryRequestUpdateInput,
  | 'previouslyHired'
  | 'payOption'
  | 'partialSalary'
  | 'spousePreviouslyHired'
  | 'spousePayOption'
  | 'spousePartialSalary'
  | 'effectiveDate'
  | 'phoneNumber'
  | 'emailAddress'
>;

export interface NsSalaryCalculatorContextType {
  /** The new staff request, or null while loading or when it could not be loaded */
  request: NsSalaryRequest | null;
  /** The signed-in person's HCM record */
  user: HcmPerson | null;
  /** The spouse's HCM record, only when the spouse joins staff in this request */
  spouse: HcmPerson | null;
  hasSpouse: boolean;

  steps: Steps[];
  currentIndex: number;
  percentComplete: number;
  handleNextStep: () => void;
  handlePreviousStep: () => void;

  isDrawerOpen: boolean;
  setDrawerOpen: Dispatch<SetStateAction<boolean>>;
  toggleDrawer: () => void;

  /** Whether the request can be changed: a draft or one sent back, not opened with mode=view */
  editing: boolean;
  /** Save these fields on the request; the cache updates right away with only them changed */
  saveAttributes: (attributes: NsSalaryAttributes) => Promise<unknown>;
  /** Whether any mutations are currently in progress */
  isMutating: boolean;
  /** Call with the mutation promise to track the start and end of mutations */
  trackMutation: <T>(mutation: Promise<T>) => Promise<T>;

  loading: boolean;
  hcmLoading: boolean;
  hcmUnavailable: boolean;
  refetchHcm: () => Promise<unknown>;
  /** The request failed to load, or it is a senior staff request */
  loadError: boolean;
  refetchRequest: () => void;
}

const NsSalaryCalculatorContext =
  createContext<NsSalaryCalculatorContextType | null>(null);

export const useNsSalaryCalculator = (): NsSalaryCalculatorContextType => {
  const context = useContext(NsSalaryCalculatorContext);
  if (!context) {
    throw new Error(
      'useNsSalaryCalculator must be used within a NsSalaryCalculatorProvider',
    );
  }
  return context;
};

const isEditableStatus = (status: SalaryRequestStatusEnum | undefined) =>
  status === SalaryRequestStatusEnum.InProgress ||
  status === SalaryRequestStatusEnum.ActionRequired;

/** True until the first answer (data or an error) comes back for a request in the URL */
const awaitingFirstLoad = (
  calculationId: string,
  data: unknown,
  error: unknown,
): boolean => {
  if (!calculationId) {
    return false;
  }
  return !data && !error;
};

const useNsRequest = (calculationId: string) => {
  const {
    data,
    loading,
    error,
    refetch: refetchQuery,
  } = useNsSalaryCalculationQuery({
    variables: { id: calculationId },
    skip: !calculationId,
  });
  const loaded = data?.salaryRequest ?? null;
  // This form only handles new staff requests; a senior one shows the load error instead
  const isSenior = loaded?.requestType === SalaryRequestFormType.Senior;
  const request = isSenior ? null : loaded;

  const refetchRequest = useCallback(() => {
    refetchQuery().catch(() => {});
  }, [refetchQuery]);

  return {
    request,
    data,
    loading,
    error,
    refetchQuery,
    refetchRequest,
    loadError: !!error || isSenior,
  };
};

const useNsHcm = (
  request: NsSalaryRequest | null,
  requestQuery: ReturnType<typeof useNsRequest>,
) => {
  const {
    data: hcmData,
    loading: hcmLoading,
    error: hcmError,
    refetch: refetchHcmQuery,
  } = useHcmQuery({ skip: !request });
  const { hcmUnavailable, refetchHcm } = useHcmUnavailable(
    { error: hcmError, refetch: refetchHcmQuery },
    { error: requestQuery.error, refetch: requestQuery.refetchQuery },
  );

  // The spouse only counts when they join staff in this request. A senior staff spouse has no
  // new staff calculations, so they are left out of the whole form.
  const spouseJoining = !!request?.spouseNewStaffCalculations;
  const user = hcmData?.hcm[0] ?? null;
  const spouse = spouseJoining ? (hcmData?.hcm[1] ?? null) : null;

  return { user, spouse, hcmLoading, hcmUnavailable, refetchHcm };
};

const useSaveAttributes = (
  request: NsSalaryRequest | null,
  trackMutation: NsSalaryCalculatorContextType['trackMutation'],
) => {
  const [updateRequest] = useUpdateNsSalaryCalculationMutation();

  return useCallback(
    async (attributes: NsSalaryAttributes) => {
      if (!request) {
        return;
      }
      return trackMutation(
        updateRequest({
          variables: {
            input: { attributes: { id: request.id, ...attributes } },
          },
          optimisticResponse: {
            updateSalaryRequest: {
              __typename: 'SalaryRequestUpdateMutationPayload',
              salaryRequest: { ...request, ...attributes },
            },
          },
        }),
      );
    },
    [request, updateRequest, trackMutation],
  );
};

interface NsSalaryCalculatorProviderProps {
  children?: React.ReactNode;
}

export const NsSalaryCalculatorProvider: React.FC<
  NsSalaryCalculatorProviderProps
> = ({ children }) => {
  const { query } = useRouter();
  const calculationId = getQueryParam(query, 'calculationId') || '';
  const viewMode = getQueryParam(query, 'mode') === 'view';

  const requestQuery = useNsRequest(calculationId);
  const { request, data, loading, error, loadError, refetchRequest } =
    requestQuery;
  const { user, spouse, hcmLoading, hcmUnavailable, refetchHcm } = useNsHcm(
    request,
    requestQuery,
  );

  const { trackMutation, isMutating } = useTrackMutation();
  const saveAttributes = useSaveAttributes(request, trackMutation);

  const editing = isEditableStatus(request?.status) && !viewMode;

  const {
    steps,
    handleNextStep,
    handlePreviousStep,
    currentIndex,
    percentComplete,
  } = useStepList(FormEnum.NsSalaryCalc);

  const [isDrawerOpen, setDrawerOpen] = useDrawerOpenState();
  const toggleDrawer = useCallback(() => {
    setDrawerOpen((prev) => !prev);
  }, []);

  const contextValue: NsSalaryCalculatorContextType = useMemo(
    () => ({
      request,
      user,
      spouse,
      hasSpouse: !!spouse,
      steps,
      currentIndex,
      percentComplete,
      handleNextStep,
      handlePreviousStep,
      isDrawerOpen,
      setDrawerOpen,
      toggleDrawer,
      editing,
      saveAttributes,
      isMutating,
      trackMutation,
      loading,
      hcmLoading,
      hcmUnavailable,
      refetchHcm,
      loadError,
      refetchRequest,
    }),
    [
      request,
      user,
      spouse,
      hcmLoading,
      hcmUnavailable,
      refetchHcm,
      steps,
      currentIndex,
      percentComplete,
      handleNextStep,
      handlePreviousStep,
      isDrawerOpen,
      setDrawerOpen,
      toggleDrawer,
      editing,
      saveAttributes,
      isMutating,
      trackMutation,
      loading,
      loadError,
      refetchRequest,
    ],
  );

  if (awaitingFirstLoad(calculationId, data, error)) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        height="100%"
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <NsSalaryCalculatorContext.Provider value={contextValue}>
      {children}
    </NsSalaryCalculatorContext.Provider>
  );
};
