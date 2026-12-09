import React from 'react';
import { TextField, TextFieldProps } from '@mui/material';
import * as yup from 'yup';
import { useAutoSave } from 'src/components/Shared/Autosave/useAutosave';
import {
  NsSalaryAttributes,
  useNsSalaryCalculator,
} from '../NsSalaryCalculatorContext';
import { useNsSaveField } from './useNsSaveField';

export interface NsAutosaveTextFieldProps
  extends Omit<
    TextFieldProps<'outlined'>,
    // Only allow overriding error and disabled props managed by useAutoSave
    | Exclude<keyof ReturnType<typeof useAutoSave>, 'disabled' | 'error'>
    | 'variant'
  > {
  fieldName: keyof NsSalaryAttributes;
  schema: yup.Schema;

  /**
   * Save on every keystroke instead of on blur. Defaults to true for select
   * boxes; opt-in for text inputs where immediate feedback is required.
   */
  saveOnChange?: boolean;
}

export const NsAutosaveTextField: React.FC<NsAutosaveTextFieldProps> = ({
  fieldName,
  schema,
  error,
  disabled,
  saveOnChange,
  ...props
}) => {
  const saveField = useNsSaveField();
  const { request, editing } = useNsSalaryCalculator();
  const value = request?.[fieldName];
  const readOnly = !request || !editing;

  const fieldProps = useAutoSave({
    value: typeof value === 'boolean' ? null : value,
    saveValue: (newValue) => saveField({ [fieldName]: newValue }),
    fieldName,
    schema,
    saveOnChange: saveOnChange ?? !!props.select,
    disabled: !!disabled || readOnly,
  });

  return (
    <TextField
      size="small"
      fullWidth
      {...fieldProps}
      {...props}
      error={!!error || !!fieldProps.error}
    />
  );
};
