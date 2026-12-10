import { OrganizationInvite, OrganizationInviteCamelCase } from '../helper';

export const CreateOrganizationInvite = (
  data: OrganizationInvite,
): OrganizationInviteCamelCase => {
  const {
    accepted_at = null,
    created_at,
    invite_user_as,
    recipient_email,
  } = data.attributes;
  return {
    id: data.id,
    acceptedAt: accepted_at,
    createdAt: created_at,
    inviteUserAs: invite_user_as,
    recipientEmail: recipient_email,
  };
};
