import * as yup from 'yup';
import { useAutoSave } from 'src/components/Shared/Autosave/useAutosave';
import { NewStaffQuestionnaireAttributesInput } from 'src/graphql/types.generated';
import {
  NewStaffQuestionnaire,
  useNsoMpdQuestionnaire,
} from './NsoMpdQuestionnaireContext';

export type QuestionnaireField = keyof NewStaffQuestionnaireAttributesInput &
  keyof NonNullable<NewStaffQuestionnaire>;

interface UseQuestionnaireAutoSaveOptions {
  fieldName: QuestionnaireField;
  schema: yup.Schema;
  saveOnChange?: boolean;
  /** Holds the field even while the questionnaire can be edited. */
  disabled?: boolean;
}

/**
 * Bridges a single questionnaire field to the shared {@link useAutoSave} hook: seeds the value
 * from the loaded questionnaire and persists edits through the context's update mutation.
 */
export const useQuestionnaireAutoSave = ({
  fieldName,
  disabled = false,
  ...options
}: UseQuestionnaireAutoSaveOptions) => {
  const { questionnaire, saveField, readOnly } = useNsoMpdQuestionnaire();

  return useAutoSave({
    value: questionnaire?.[fieldName],
    saveValue: (value) => saveField({ [fieldName]: value }),
    fieldName,
    disabled: readOnly || disabled,
    ...options,
  });
};
