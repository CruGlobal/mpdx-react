import React from 'react';
import { render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { SalaryRequestStatusEnum } from 'src/graphql/types.generated';
import { NsCurrentStep } from './NsCurrentStep';
import {
  NsCurrentIndex,
  NsHcmLoaded,
  NsSalaryCalculatorTestWrapper,
  NsSalaryCalculatorTestWrapperProps,
} from './NsSalaryCalculatorTestWrapper';
import { NsStepNavigation } from './NsStepNavigation';

const mutationSpy = jest.fn();

const renderForm = (props: NsSalaryCalculatorTestWrapperProps = {}) =>
  render(
    <NsSalaryCalculatorTestWrapper onCall={mutationSpy} {...props}>
      <NsHcmLoaded />
      <NsCurrentIndex />
      <NsCurrentStep />
      <NsStepNavigation />
    </NsSalaryCalculatorTestWrapper>,
  );

type Utils = ReturnType<typeof renderForm>;

const pressContinue = async ({ getByRole, findByRole }: Utils, to: string) => {
  const button = getByRole('button', { name: 'Continue' });
  await waitFor(() => expect(button).toBeEnabled());
  userEvent.click(button);
  expect(await findByRole('heading', { name: to })).toBeInTheDocument();
};

/** Walks a ready request from step 1 to Summary and presses Submit, then confirms */
const submitFromSummary = async (utils: Utils) => {
  await utils.findByText('HCM loaded');
  await pressContinue(utils, 'Salary Calculation');
  await pressContinue(utils, 'Pay While Raising Support');
  await pressContinue(utils, 'Summary');

  const submit = utils.getByRole('button', { name: 'Submit' });
  await waitFor(() => expect(submit).toBeEnabled());
  userEvent.click(submit);
  const dialog = await utils.findByRole('dialog', {
    name: 'Are you ready to send your New Staff Salary Request?',
  });
  userEvent.click(
    within(dialog).getByRole('button', { name: 'Yes, Continue' }),
  );
  await waitFor(() =>
    expect(mutationSpy).toHaveGraphqlOperation('SubmitNsSalaryCalculation', {
      id: 'ns-request-1',
    }),
  );
};

describe('NsStepNavigation', () => {
  it('opens the Receipt after the request is sent', async () => {
    const utils = renderForm();
    await submitFromSummary(utils);

    expect(
      await utils.findByText('Your New Staff Salary Request has been sent.'),
    ).toBeInTheDocument();
    expect(utils.getByTestId('current-index')).toHaveTextContent('4');
  });

  it('stays on Summary with the answers kept when sending fails', async () => {
    const utils = renderForm({
      submitError: new GraphQLError('Something went wrong'),
    });
    await submitFromSummary(utils);

    // The dialog closes and the form stays put, so nothing is lost
    await waitFor(() =>
      expect(utils.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    // The page stays aria-hidden until the dialog's close transition ends
    expect(
      await utils.findByRole('heading', { name: 'Summary' }),
    ).toBeInTheDocument();
    expect(utils.getByTestId('current-index')).toHaveTextContent('3');
    expect(
      utils.queryByText('Your New Staff Salary Request has been sent.'),
    ).not.toBeInTheDocument();
    expect(utils.getByRole('textbox', { name: 'Phone Number' })).toHaveValue(
      '555-0101',
    );
    // Submit can be pressed again
    expect(utils.getByRole('button', { name: 'Submit' })).toBeEnabled();
  });

  it('offers Discard on a draft only', async () => {
    const draft = renderForm();
    await draft.findByText('HCM loaded');
    expect(draft.getByRole('button', { name: 'Discard' })).toBeInTheDocument();
    draft.unmount();

    const sentBack = renderForm({
      request: { status: SalaryRequestStatusEnum.ActionRequired },
    });
    await sentBack.findByText('HCM loaded');
    expect(
      sentBack.getByRole('button', { name: 'Continue' }),
    ).toBeInTheDocument();
    expect(
      sentBack.queryByRole('button', { name: 'Discard' }),
    ).not.toBeInTheDocument();
  });

  it('shows no navigation for a sent request', async () => {
    const { findByText, queryByRole } = renderForm({
      request: { status: SalaryRequestStatusEnum.Pending },
    });
    await findByText('HCM loaded');

    expect(queryByRole('button', { name: 'Continue' })).not.toBeInTheDocument();
    expect(queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
  });
});
