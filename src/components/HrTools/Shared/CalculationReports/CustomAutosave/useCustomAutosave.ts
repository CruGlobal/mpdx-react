import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { TextFieldProps } from '@mui/material';
import { prepareDataForValidation } from 'formik';
import * as yup from 'yup';
import { useLocale } from 'src/hooks/useLocale';
import { useSyncedState } from 'src/hooks/useSyncedState';
import { display, isDecimal, parseInput } from './Helper/formatHelper';

// By default, treats all fields as currency numbers and auto-formats them
// Pass field names in 'stringFields' to treat them as plain text instead

interface UseCustomAutoSaveOptions<Value extends string | number | boolean> {
  value: Value | null | undefined;
  saveValue: (value: Value | null) => Promise<unknown>;
  fieldName: string;
  schema: yup.Schema;
  //eslint-disable-next-line @typescript-eslint/no-explicit-any
  setFieldValue: (field: string, value: any, shouldValidate?: boolean) => void;
  setFieldTouched: (
    field: string,
    touched?: boolean,
    shouldValidate?: boolean,
  ) => void;
  submitCount?: number;
  disabled?: boolean;
  stringFields?: string[];
}

export const useCustomAutoSave = <Value extends string | number | boolean>({
  value,
  saveValue,
  fieldName,
  schema,
  setFieldValue,
  setFieldTouched,
  submitCount,
  disabled = false,
  stringFields,
}: UseCustomAutoSaveOptions<Value>) => {
  const locale = useLocale();
  const currency = 'USD';
  const isString = stringFields?.includes(fieldName) ?? false;

  const [focused, setFocused] = useState<string | null>(null);
  const isEditing = (name: string) => {
    return focused === name;
  };
  const [hasInteracted, setHasInteracted] = useState(false);

  const [internalValue, setInternalValue] = useSyncedState(
    value?.toString() ?? '',
  );

  // Keep track of last saved value
  const [lastSaved, setLastSaved] = useState<Value | null>(value ?? null);

  useEffect(() => {
    setLastSaved(value ?? null);
  }, [value]);

  const parseValue = useCallback(
    (valueToValidate: string) => {
      try {
        // Use the same logic that Formik does to massage data before schema validation: primarily
        // converting empty strings to undefined
        const values = prepareDataForValidation({
          [fieldName]: valueToValidate,
        });
        const parsedValue: Value | null =
          schema.validateSyncAt(fieldName, values) ?? null;
        return { parsedValue, errorMessage: null };
      } catch (error) {
        if (error instanceof yup.ValidationError) {
          return { parsedValue: null, errorMessage: error.message };
        }
        throw error;
      }
    },
    [fieldName, schema],
  );

  const { parsedValue, errorMessage } = useMemo(
    () => parseValue(internalValue),
    [parseValue, internalValue],
  );

  return {
    value: isString
      ? internalValue
      : display(isEditing, fieldName, internalValue, currency, locale),
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      setHasInteracted(true);
      const newValue = event.target.value;

      if (newValue === '') {
        setInternalValue('');
        setFieldValue(fieldName, null);
        return;
      }

      // String fields are not parsed or formatted
      if (isString) {
        setInternalValue(newValue);
        setFieldValue(fieldName, newValue);
        // Preserves raw string while mid-typing decimals
      } else if (isDecimal(newValue)) {
        setInternalValue(newValue);
        setFieldValue(fieldName, Number(newValue));
        // Handles formatted input by stripping non-digit characters
      } else {
        const parsed = parseInput(newValue);
        setInternalValue(String(parsed ?? ''));
        setFieldValue(fieldName, parsed ?? null);
      }
    },
    onBlur: () => {
      setHasInteracted(true);
      setFieldTouched(fieldName, true, true);

      if (focused === fieldName) {
        setFocused(null);
      }

      if (internalValue === '') {
        if (lastSaved !== null) {
          // The global Apollo error link already shows and reports mutation errors.
          // Catch them here so RUM doesn't also log an unhandled rejection.
          saveValue(null).catch(() => {});
          setLastSaved(null);
        }
        return;
      }

      if (!errorMessage && parsedValue !== lastSaved) {
        saveValue(parsedValue).catch(() => {});
        setLastSaved(parsedValue);
      }
    },
    onFocus: () => setFocused(fieldName),
    disabled,
    ...(!disabled && errorMessage && (hasInteracted || submitCount)
      ? { error: true, helperText: errorMessage }
      : {}),
  } satisfies Partial<TextFieldProps>;
};
