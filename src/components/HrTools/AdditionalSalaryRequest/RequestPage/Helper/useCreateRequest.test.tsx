import React from 'react';
import { renderHook } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import {
  AdditionalSalaryRequestContext,
  AdditionalSalaryRequestType,
} from '../../Shared/AdditionalSalaryRequestContext';
import { useCreateRequest } from './useCreateRequest';

const mutationSpy = jest.fn();
const mockEnqueue = jest.fn();
const trackMutation = jest.fn((promise) => promise);

jest.mock('notistack', () => ({
  ...jest.requireActual('notistack'),
  useSnackbar: () => ({ enqueueSnackbar: mockEnqueue }),
}));

const errorMessage = "We couldn't start your request. Please try again.";

interface WrapperOptions {
  createFails?: boolean;
  isSpouse?: boolean;
}

const makeWrapper =
  ({ createFails = false, isSpouse = false }: WrapperOptions = {}) =>
  // eslint-disable-next-line react/display-name
  ({ children }: { children: React.ReactNode }) => (
    <GqlMockedProvider
      mocks={{
        CreateAdditionalSalaryRequest: {
          createAdditionalSalaryRequest: createFails
            ? () => {
                throw new GraphQLError('Server error');
              }
            : { additionalSalaryRequest: { id: 'new-request-id' } },
        },
      }}
      onCall={mutationSpy}
    >
      <AdditionalSalaryRequestContext.Provider
        value={
          {
            trackMutation,
            isSpouse,
            user: {
              staffInfo: {
                primaryPhoneNumber: '555-123-4567',
                emailAddress: 'john.doe@example.com',
              },
            },
          } as unknown as AdditionalSalaryRequestType
        }
      >
        {children}
      </AdditionalSalaryRequestContext.Provider>
    </GqlMockedProvider>
  );

const createVariables = () =>
  mutationSpy.mock.calls.find(
    ([{ operation }]) =>
      operation.operationName === 'CreateAdditionalSalaryRequest',
  )?.[0].operation.variables;

describe('useCreateRequest', () => {
  it('creates the request and returns true when the mutation works', async () => {
    const { result } = renderHook(() => useCreateRequest(), {
      wrapper: makeWrapper(),
    });

    expect(await result.current.createNewRequest()).toBe(true);

    expect(mutationSpy).toHaveGraphqlOperation(
      'CreateAdditionalSalaryRequest',
      {
        attributes: {
          phoneNumber: '555-123-4567',
          emailAddress: 'john.doe@example.com',
        },
      },
    );
    expect(createVariables()?.isSpouse).toBeUndefined();
    expect(trackMutation).toHaveBeenCalledTimes(1);
    expect(mockEnqueue).not.toHaveBeenCalled();
  });

  it('creates the request for the spouse when viewing as the spouse', async () => {
    const { result } = renderHook(() => useCreateRequest(), {
      wrapper: makeWrapper({ isSpouse: true }),
    });

    expect(await result.current.createNewRequest()).toBe(true);

    expect(mutationSpy).toHaveGraphqlOperation(
      'CreateAdditionalSalaryRequest',
      { isSpouse: true },
    );
  });

  it('returns false and shows an error snackbar when the mutation fails', async () => {
    const { result } = renderHook(() => useCreateRequest(), {
      wrapper: makeWrapper({ createFails: true }),
    });

    // Resolves instead of rejecting, so nothing is left unhandled
    expect(await result.current.createNewRequest()).toBe(false);

    expect(mutationSpy).toHaveGraphqlOperation('CreateAdditionalSalaryRequest');
    expect(mockEnqueue).toHaveBeenCalledTimes(1);
    expect(mockEnqueue).toHaveBeenCalledWith(errorMessage, {
      variant: 'error',
    });
  });
});
