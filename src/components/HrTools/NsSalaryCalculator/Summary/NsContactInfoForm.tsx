import React, { useMemo } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { phoneNumber } from 'src/lib/yupHelpers';
import { NsAutosaveTextField } from '../Autosave/NsAutosaveTextField';
import { useNsSalaryCalculator } from '../NsSalaryCalculatorContext';

interface NsContactInfoFormProps {
  /** Show the contact info as text instead of inputs */
  readOnly?: boolean;
}

const ContactInfoText: React.FC = () => {
  const { t } = useTranslation();
  const { request } = useNsSalaryCalculator();

  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} gap={{ xs: 1, sm: 4 }}>
      <Box>
        <Typography variant="body2" color="text.secondary">
          {t('Phone Number')}
        </Typography>
        <Typography>{request?.phoneNumber || '—'}</Typography>
      </Box>
      <Box>
        <Typography variant="body2" color="text.secondary">
          {t('Email')}
        </Typography>
        <Typography>{request?.emailAddress || '—'}</Typography>
      </Box>
    </Stack>
  );
};

const ContactInfoInputs: React.FC = () => {
  const { t } = useTranslation();

  const schema = useMemo(
    () =>
      yup.object({
        phoneNumber: phoneNumber(t).required(t('Phone Number is required')),
        emailAddress: yup
          .string()
          .email(t('Invalid email address'))
          .required(t('Email is required')),
      }),
    [t],
  );

  return (
    <>
      <Typography>
        {t(
          'Please confirm your contact information, then click "Submit" to send your request.',
        )}
      </Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}>
        <NsAutosaveTextField
          label={t('Phone Number')}
          sx={{ width: { sm: '40%' } }}
          fieldName="phoneNumber"
          schema={schema}
        />
        <NsAutosaveTextField
          label={t('Email')}
          sx={{ width: { sm: '60%' } }}
          fieldName="emailAddress"
          schema={schema}
        />
      </Stack>
      <Typography variant="body2" sx={{ fontSize: 13 }}>
        {t(
          'This email address and phone number will be used to contact you regarding this request. Changing these will not change your permanent record.',
        )}
      </Typography>
    </>
  );
};

/** The phone number and email Staff Accounting uses to reach the person about this request */
export const NsContactInfoForm: React.FC<NsContactInfoFormProps> = ({
  readOnly,
}) => {
  const { t } = useTranslation();
  const { editing } = useNsSalaryCalculator();

  return (
    <Stack gap={2}>
      <Typography variant="h6">{t('Contact Information')}</Typography>
      {editing && !readOnly ? <ContactInfoInputs /> : <ContactInfoText />}
    </Stack>
  );
};
