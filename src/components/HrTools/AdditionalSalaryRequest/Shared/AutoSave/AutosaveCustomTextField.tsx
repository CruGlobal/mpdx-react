import React from 'react';
import { TextField, TextFieldProps } from '@mui/material';
import { useFormikContext } from 'formik';
import { useCustomAutoSave } from 'src/components/HrTools/Shared/CalculationReports/CustomAutosave/useCustomAutosave';
import { PageEnum } from 'src/components/HrTools/Shared/CalculationReports/Shared/sharedTypes';
import { CompleteFormValues } from '../../AdditionalSalaryRequest';
import { useAdditionalSalaryRequest } from '../AdditionalSalaryRequestContext';
import { useSaveField } from './useSaveField';

interface AutosaveCustomTextFieldProps
  extends Omit<
    TextFieldProps,
    'value' | 'onChange' | 'onBlur' | 'error' | 'helperText'
  > {
  fieldName: keyof CompleteFormValues;
  variant?: 'filled' | 'outlined' | 'standard';
}

export const AutosaveCustomTextField: React.FC<
  AutosaveCustomTextFieldProps
> = ({ variant, fieldName, disabled, ...props }) => {
  const { pageType, requestData } = useAdditionalSalaryRequest();
  const request = requestData?.latestAdditionalSalaryRequest;
  const formikContext = useFormikContext<CompleteFormValues>();
  const {
    setFieldValue,
    setFieldTouched,
    values: formValues,
    submitCount,
    validationSchema: schema,
  } = formikContext;

  const saveField = useSaveField({ formValues });

  const fieldProps = useCustomAutoSave({
    value: request?.[fieldName],
    saveValue: (value) => saveField({ [fieldName]: value }),
    fieldName: fieldName as string,
    schema,
    setFieldValue,
    setFieldTouched,
    submitCount,
    disabled: pageType === PageEnum.View || !!disabled,
    stringFields: ['phoneNumber', 'emailAddress', 'additionalInfo'],
  });

  return (
    <TextField
      variant={variant}
      {...fieldProps}
      {...props}
      FormHelperTextProps={{
        sx: { marginLeft: 0 },
        ...props.FormHelperTextProps,
      }}
    />
  );
};
