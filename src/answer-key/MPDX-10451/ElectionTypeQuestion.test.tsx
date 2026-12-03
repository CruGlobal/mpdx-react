import React from 'react';
import { ThemeProvider } from '@emotion/react';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Formik, useFormikContext } from 'formik';
import { GraphQLError } from 'graphql';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { CompleteFormValues } from 'src/components/HrTools/AdditionalSalaryRequest/AdditionalSalaryRequest';
import { Deduction } from 'src/components/HrTools/AdditionalSalaryRequest/CompleteForm/Deduction/Deduction';
import { AdditionalSalaryRequestProvider } from 'src/components/HrTools/AdditionalSalaryRequest/Shared/AdditionalSalaryRequestContext';
import { useSaveField } from 'src/components/HrTools/AdditionalSalaryRequest/Shared/AutoSave/useSaveField';
import { defaultCompleteFormValues } from 'src/components/HrTools/AdditionalSalaryRequest/Shared/CompleteForm.mock';
import { PageEnum } from 'src/components/HrTools/Shared/CalculationReports/Shared/sharedTypes';
import { ElectionType403bEnum } from 'src/graphql/types.generated';
import theme from 'src/theme';

// Jest reports each rejected save left unhandled as a test failure, so a
// failing-save test passing proves the failed save was caught.

const mutationSpy = jest.fn();

interface TestComponentProps {
  saveFails: boolean;
  children?: React.ReactNode;
}

const initialValues: CompleteFormValues = {
  ...defaultCompleteFormValues,
  electionType403b: ElectionType403bEnum.None,
};

const TestComponent: React.FC<TestComponentProps> = ({
  saveFails,
  children,
}) => (
  <ThemeProvider theme={theme}>
    <SnackbarProvider>
      <TestRouter router={{ query: { accountListId: 'account-list-1' } }}>
        <GqlMockedProvider
          mocks={{
            AdditionalSalaryRequest: {
              latestAdditionalSalaryRequest: {
                id: 'test-request-id',
                electionType403b: ElectionType403bEnum.None,
              },
            },
            ...(saveFails
              ? {
                  UpdateAdditionalSalaryRequest: {
                    updateAdditionalSalaryRequest: () => {
                      throw new GraphQLError('Server error');
                    },
                  },
                }
              : {}),
          }}
          onCall={mutationSpy}
        >
          <AdditionalSalaryRequestProvider
            requestId="test-request-id"
            initialPageType={PageEnum.New}
          >
            <Formik initialValues={initialValues} onSubmit={() => {}}>
              <>
                <Deduction />
                {children}
              </>
            </Formik>
          </AdditionalSalaryRequestProvider>
        </GqlMockedProvider>
      </TestRouter>
    </SnackbarProvider>
  </ThemeProvider>
);

// Let the rejected save settle so an unhandled rejection would surface
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

const pickRoth = async (
  findByRole: ReturnType<typeof render>['findByRole'],
) => {
  const roth = await findByRole('radio', {
    name: '100% of this request goes to my Roth 403(b)',
  });
  // The save needs the loaded request, so wait for it before picking
  await waitFor(() =>
    expect(mutationSpy).toHaveGraphqlOperation('AdditionalSalaryRequest'),
  );
  userEvent.click(roth);
};

describe('MPDX-10451 ASR 403(b) election type', () => {
  beforeEach(() => {
    mutationSpy.mockClear();
  });

  it('catches a failed save of the 403(b) choice', async () => {
    const { findByRole } = render(<TestComponent saveFails />);

    await pickRoth(findByRole);

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateAdditionalSalaryRequest',
        { attributes: { electionType403b: ElectionType403bEnum.Roth } },
      ),
    );
    await settle();
  });

  it('still rejects from the shared save, so other callers see the failure', async () => {
    let saveField: ReturnType<typeof useSaveField> | undefined;
    const SaveFieldProbe: React.FC = () => {
      const { values } = useFormikContext<CompleteFormValues>();
      saveField = useSaveField({ formValues: values });
      return null;
    };
    render(
      <TestComponent saveFails>
        <SaveFieldProbe />
      </TestComponent>,
    );
    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('AdditionalSalaryRequest'),
    );
    await settle();

    await expect(
      saveField?.({ electionType403b: ElectionType403bEnum.Pretax }),
    ).rejects.toThrow('Server error');
  });

  it('saves the picked 403(b) choice', async () => {
    const { findByRole } = render(<TestComponent saveFails={false} />);

    await pickRoth(findByRole);

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateAdditionalSalaryRequest',
        { attributes: { electionType403b: ElectionType403bEnum.Roth } },
      ),
    );
  });
});
