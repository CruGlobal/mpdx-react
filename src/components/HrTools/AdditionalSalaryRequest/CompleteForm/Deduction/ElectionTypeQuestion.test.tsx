import React from 'react';
import { ThemeProvider } from '@emotion/react';
import { Table, TableBody } from '@mui/material';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Formik } from 'formik';
import { GraphQLError } from 'graphql';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import { PageEnum } from 'src/components/HrTools/Shared/CalculationReports/Shared/sharedTypes';
import { ElectionType403bEnum } from 'src/graphql/types.generated';
import theme from 'src/theme';
import { CompleteFormValues } from '../../AdditionalSalaryRequest';
import { AdditionalSalaryRequestProvider } from '../../Shared/AdditionalSalaryRequestContext';
import { defaultCompleteFormValues } from '../../Shared/CompleteForm.mock';
import { ElectionTypeQuestion } from './ElectionTypeQuestion';

const mutationSpy = jest.fn();

interface TestComponentProps {
  saveFails?: boolean;
}

const initialValues: CompleteFormValues = {
  ...defaultCompleteFormValues,
  electionType403b: ElectionType403bEnum.None,
};

// Built by hand because AdditionalSalaryRequestTestWrapper can't make the
// update mutation fail
const TestComponent: React.FC<TestComponentProps> = ({ saveFails = false }) => (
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
            ...(saveFails && {
              UpdateAdditionalSalaryRequest: {
                updateAdditionalSalaryRequest: () => {
                  throw new GraphQLError('Server error');
                },
              },
            }),
          }}
          onCall={mutationSpy}
        >
          <AdditionalSalaryRequestProvider
            requestId="test-request-id"
            initialPageType={PageEnum.New}
          >
            <Formik initialValues={initialValues} onSubmit={() => {}}>
              <Table>
                <TableBody>
                  <ElectionTypeQuestion />
                </TableBody>
              </Table>
            </Formik>
          </AdditionalSalaryRequestProvider>
        </GqlMockedProvider>
      </TestRouter>
    </SnackbarProvider>
  </ThemeProvider>
);

// Jest fails the test on an unhandled rejection, so give a rejected save time
// to surface before the test ends
const flushRejections = () => new Promise((resolve) => setTimeout(resolve, 50));

const pickRoth = async (
  findByRole: ReturnType<typeof render>['findByRole'],
) => {
  const roth = await findByRole('radio', {
    name: '100% of this request goes to my Roth 403(b)',
  });
  // The save is skipped until the request loads
  await waitFor(() =>
    expect(mutationSpy).toHaveGraphqlOperation('AdditionalSalaryRequest'),
  );
  userEvent.click(roth);
  return roth;
};

describe('ElectionTypeQuestion', () => {
  it('saves the picked 403(b) choice', async () => {
    const { findByRole } = render(<TestComponent />);

    await pickRoth(findByRole);

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateAdditionalSalaryRequest',
        {
          id: 'test-request-id',
          attributes: { electionType403b: ElectionType403bEnum.Roth },
        },
      ),
    );
  });

  it('catches a failed save and keeps the picked choice', async () => {
    const { findByRole } = render(<TestComponent saveFails />);

    const roth = await pickRoth(findByRole);

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateAdditionalSalaryRequest',
        { attributes: { electionType403b: ElectionType403bEnum.Roth } },
      ),
    );
    await flushRejections();
    expect(roth).toBeChecked();
  });
});
