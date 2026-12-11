import React, { useEffect, useId } from 'react';
import {
  FormControl,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  Radio,
  RadioGroup,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useOptionalAutosaveForm } from 'src/components/Shared/Autosave/AutosaveForm';

/**
 * Tell the surrounding AutosaveForm whether a radio group has a valid answer. useAutoSave only
 * handles text fields, so radio groups report their own status.
 */
export const useRadioValidity = (fieldName: string, valid: boolean): void => {
  const { markValid, markInvalid } = useOptionalAutosaveForm() ?? {};

  useEffect(() => {
    if (valid) {
      markValid?.(fieldName);
    } else {
      markInvalid?.(fieldName);
    }

    // A removed field must not keep the form invalid
    return () => {
      markValid?.(fieldName);
    };
  }, [fieldName, valid, markValid, markInvalid]);
};

const toRadioValue = (value: boolean | null | undefined): string => {
  if (value === true) {
    return 'yes';
  }
  if (value === false) {
    return 'no';
  }
  return '';
};

interface YesNoQuestionProps {
  question: string;
  value: boolean | null | undefined;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  /** Shown under the question, with the group marked as an error */
  errorText?: string;
  onBlur?: React.FocusEventHandler;
}

/** A Yes/No radio group named by its question */
export const YesNoQuestion: React.FC<YesNoQuestionProps> = ({
  question,
  value,
  onChange,
  disabled,
  errorText,
  onBlur,
}) => {
  const { t } = useTranslation();
  const questionId = useId();
  const helperId = useId();

  return (
    <FormControl disabled={disabled} error={!!errorText} onBlur={onBlur}>
      <FormLabel id={questionId} sx={{ color: 'text.primary' }}>
        {question}
      </FormLabel>
      <RadioGroup
        row
        aria-labelledby={questionId}
        aria-describedby={errorText ? helperId : undefined}
        value={toRadioValue(value)}
        onChange={(event) => onChange(event.target.value === 'yes')}
      >
        <FormControlLabel value="yes" control={<Radio />} label={t('Yes')} />
        <FormControlLabel value="no" control={<Radio />} label={t('No')} />
      </RadioGroup>
      {errorText && <FormHelperText id={helperId}>{errorText}</FormHelperText>}
    </FormControl>
  );
};
