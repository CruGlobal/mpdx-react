import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  NewStaffQuestionnaireMaritalStatusEnum,
  UsStaffGroupEnum,
} from 'src/graphql/types.generated';
import { NsoMpdQuestionnaireTestWrapper } from '../NsoMpdQuestionnaireTestWrapper';
import { StaffInformation } from './StaffInformation';

const recordFieldLabels = [
  'Staff Status',
  'Family Status',
  'Age',
  'Tenure',
  'Address',
  'Cell Phone Number',
];

describe('StaffInformation', () => {
  it("shows the staff member's information from the questionnaire", async () => {
    const { findByRole, getByRole } = render(
      <NsoMpdQuestionnaireTestWrapper>
        <StaffInformation />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    expect(
      await findByRole('heading', { name: 'John Doe' }),
    ).toBeInTheDocument();
    expect(getByRole('textbox', { name: 'Staff Status' })).toHaveValue(
      'New Staff',
    );
    expect(getByRole('textbox', { name: 'Family Status' })).toHaveValue(
      'Married',
    );
    expect(getByRole('textbox', { name: 'Age' })).toHaveValue('30-34');
    expect(getByRole('textbox', { name: 'Tenure' })).toHaveValue('0');
    expect(getByRole('textbox', { name: 'Address' })).toHaveValue(
      '123 Main St, Apt 4, Miami, FL 33101',
    );
  });

  it("shows the viewer's avatar on the staff member's card only to new staff", async () => {
    const { findByRole, container, unmount } = render(
      <NsoMpdQuestionnaireTestWrapper>
        <StaffInformation />
      </NsoMpdQuestionnaireTestWrapper>,
    );
    await findByRole('heading', { name: 'John Doe' });
    await waitFor(() =>
      expect(container.querySelector('img[src="avatar.jpg"]')).not.toBeNull(),
    );
    unmount();

    // A senior staff spouse can open the questionnaire, but the card is not about them
    const onCall = jest.fn();
    const spouseView = render(
      <NsoMpdQuestionnaireTestWrapper
        usStaffGroup={UsStaffGroupEnum.SeniorStaff}
        onCall={onCall}
      >
        <StaffInformation />
      </NsoMpdQuestionnaireTestWrapper>,
    );
    await spouseView.findByRole('heading', { name: 'John Doe' });
    await waitFor(() => expect(onCall).toHaveGraphqlOperation('GetUser'));
    await act(async () => {});
    expect(
      spouseView.container.querySelector('img[src="avatar.jpg"]'),
    ).toBeNull();
  });

  it('shows international and stint new staff their own avatar', async () => {
    const { findByRole, container } = render(
      <NsoMpdQuestionnaireTestWrapper
        usStaffGroup={UsStaffGroupEnum.NewInternationalStaff}
      >
        <StaffInformation />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    await findByRole('heading', { name: 'John Doe' });
    await waitFor(() =>
      expect(container.querySelector('img[src="avatar.jpg"]')).not.toBeNull(),
    );
  });

  it('offers a spouse viewer a way back to themselves when the spouse name is blank', async () => {
    const onCall = jest.fn();
    const { findByRole } = render(
      <NsoMpdQuestionnaireTestWrapper
        usStaffGroup={UsStaffGroupEnum.SeniorStaff}
        newStaffQuestionnaire={{ spouseFirstName: null }}
        onCall={onCall}
      >
        <StaffInformation />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    await waitFor(() => expect(onCall).toHaveGraphqlOperation('GetUser'));
    expect(
      await findByRole('button', { name: 'View Yourself' }),
    ).toBeInTheDocument();
  });

  it("toggles to the spouse's information", async () => {
    const { findByRole, getByRole } = render(
      <NsoMpdQuestionnaireTestWrapper>
        <StaffInformation />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    userEvent.click(await findByRole('button', { name: 'View Jane' }));

    expect(getByRole('heading', { name: 'Jane Doe' })).toBeInTheDocument();
    expect(getByRole('textbox', { name: 'Age' })).toHaveValue('Under 30');
    expect(getByRole('textbox', { name: 'Tenure' })).toHaveValue('2');
    expect(getByRole('textbox', { name: 'Staff Status' })).toHaveValue(
      'Already on Staff',
    );
  });

  it('points the user at HR to correct the tenure', async () => {
    const { findByRole } = render(
      <NsoMpdQuestionnaireTestWrapper>
        <StaffInformation />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    const tenure = await findByRole('textbox', { name: 'Tenure' });
    const helper = document.getElementById(
      tenure.getAttribute('aria-describedby') ?? '',
    );
    expect(helper).toHaveTextContent('Email HR (hr@cru.org) to update this.');
  });

  it('asks the user to email HR, copying the MPD Team, to correct their information', async () => {
    const { findAllByRole } = render(
      <NsoMpdQuestionnaireTestWrapper>
        <StaffInformation />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    const links = await findAllByRole('link', { name: 'hr@cru.org' });
    expect(links).toHaveLength(2);
    expect(links[0].closest('p')).toHaveTextContent(
      'If something is incorrect, please email HR (hr@cru.org) and HR will make the correction.',
    );
    links.forEach((link) =>
      expect(link).toHaveAttribute(
        'href',
        'mailto:hr@cru.org?cc=mpdhelp@cru.org',
      ),
    );
  });

  it('shows each person read-only cell phone number', async () => {
    const { findByRole, getByRole } = render(
      <NsoMpdQuestionnaireTestWrapper
        newStaffQuestionnaire={{
          phoneNumber: '(305) 000-1111',
          spousePhoneNumber: '(305) 222-3333',
        }}
      >
        <StaffInformation />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    // Wait for the questionnaire data to load (the name is data-dependent).
    await findByRole('heading', { name: 'John Doe' });

    const phone = getByRole('textbox', { name: 'Cell Phone Number' });
    expect(phone).toHaveValue('(305) 000-1111');
    expect(phone).toBeDisabled();

    userEvent.click(getByRole('button', { name: 'View Jane' }));

    expect(getByRole('textbox', { name: 'Cell Phone Number' })).toHaveValue(
      '(305) 222-3333',
    );
  });

  it('hides the spouse toggle and shows Single without a spouse', async () => {
    const { findByRole, getByRole, queryByRole } = render(
      <NsoMpdQuestionnaireTestWrapper hasSpouse={false}>
        <StaffInformation />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    expect(
      await findByRole('heading', { name: 'John Doe' }),
    ).toBeInTheDocument();
    expect(queryByRole('button', { name: /View/ })).not.toBeInTheDocument();
    expect(getByRole('textbox', { name: 'Family Status' })).toHaveValue(
      'Single',
    );
  });

  it('hides the spouse toggle and shows SOSA for a sosa staff member', async () => {
    const { findByRole, getByRole, queryByRole } = render(
      <NsoMpdQuestionnaireTestWrapper
        newStaffQuestionnaire={{
          maritalStatus: NewStaffQuestionnaireMaritalStatusEnum.Sosa,
          spouseFirstName: null,
        }}
      >
        <StaffInformation />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    expect(
      await findByRole('heading', { name: 'John Doe' }),
    ).toBeInTheDocument();
    expect(queryByRole('button', { name: /View/ })).not.toBeInTheDocument();
    expect(getByRole('textbox', { name: 'Family Status' })).toHaveValue('SOSA');
  });

  it('shows a "Not on record" placeholder for an empty field', async () => {
    const { findByRole } = render(
      <NsoMpdQuestionnaireTestWrapper
        newStaffQuestionnaire={{ phoneNumber: '' }}
      >
        <StaffInformation />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    const phone = await findByRole('textbox', { name: 'Cell Phone Number' });
    expect(phone).toHaveValue('');
    expect(phone).toHaveAttribute('placeholder', 'Not on record');
  });

  it('disables every on-record field so none of them look editable', async () => {
    const { findByRole, getByRole } = render(
      <NsoMpdQuestionnaireTestWrapper>
        <StaffInformation />
      </NsoMpdQuestionnaireTestWrapper>,
    );

    await findByRole('heading', { name: 'John Doe' });

    const expectDisabled = (name: string) =>
      expect(getByRole('textbox', { name })).toBeDisabled();

    recordFieldLabels.forEach(expectDisabled);

    // The fields re-render inside the spouse toggle, so the greying has to survive it.
    userEvent.click(getByRole('button', { name: 'View Jane' }));
    recordFieldLabels.forEach(expectDisabled);
  });
});
