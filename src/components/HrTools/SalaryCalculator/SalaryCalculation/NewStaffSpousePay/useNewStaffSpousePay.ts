import React, { useState } from 'react';
import {
  SalaryRequestPayOption,
  SalaryRequestUpdateInput,
} from 'src/graphql/types.generated';
import { useRadioValidity } from '../../../NsSalaryCalculator/Shared/YesNoQuestion';
import { useSaveField } from '../../Autosave/useSaveField';
import {
  NewStaffSpouse,
  SalaryCalculatorContextType,
  useSalaryCalculator,
} from '../../SalaryCalculatorContext/SalaryCalculatorContext';

type Calculation = SalaryCalculatorContextType['calculation'];

interface SpouseAnswers {
  setByHr: boolean;
  previouslyHiredRequired: boolean;
  previouslyHired: boolean | null | undefined;
  previouslyHiredAnswered: boolean;
  delayedBlocked: boolean;
  choice: SalaryRequestPayOption | undefined;
}

const noSpouseAnswers: SpouseAnswers = {
  setByHr: false,
  previouslyHiredRequired: false,
  previouslyHired: undefined,
  previouslyHiredAnswered: false,
  delayedBlocked: false,
  choice: undefined,
};

/** HR put the spouse on Delayed Payroll, so it is their only choice and the form can't change it */
const isSetByHr = (newStaffSpouse: NewStaffSpouse): boolean =>
  newStaffSpouse.payOptions.every(
    (option) => option === SalaryRequestPayOption.Delayed,
  );

/** Delayed Payroll is closed to a spouse Cru hired before */
export const isBlockedOption = (
  option: SalaryRequestPayOption,
  delayedBlocked: boolean,
): boolean => option === SalaryRequestPayOption.Delayed && delayedBlocked;

const getStoredChoice = (
  newStaffSpouse: NewStaffSpouse,
  calculation: Calculation,
  setByHr: boolean,
) => (setByHr ? newStaffSpouse.payOption : calculation?.spousePayOption);

const getSpouseAnswers = (
  newStaffSpouse: NewStaffSpouse,
  calculation: Calculation,
): SpouseAnswers => {
  const setByHr = isSetByHr(newStaffSpouse);
  const previouslyHiredRequired = !!newStaffSpouse.previouslyHiredRequired;
  const previouslyHired = calculation?.spousePreviouslyHired;
  const delayedBlocked = previouslyHiredRequired && previouslyHired === true;

  // A stored choice the spouse can't have any more counts as no choice
  const storedChoice = getStoredChoice(newStaffSpouse, calculation, setByHr);
  const choice = newStaffSpouse.payOptions.find(
    (option) =>
      option === storedChoice && !isBlockedOption(option, delayedBlocked),
  );

  return {
    setByHr,
    previouslyHiredRequired,
    previouslyHired,
    previouslyHiredAnswered:
      previouslyHired !== null && previouslyHired !== undefined,
    delayedBlocked,
    choice,
  };
};

// The API refuses Delayed Payroll for someone Cru hired before, so a Yes clears that choice in the same save
const previouslyHiredUpdate = (
  value: boolean,
  choice: SalaryRequestPayOption | undefined,
): Partial<SalaryRequestUpdateInput> =>
  value && choice === SalaryRequestPayOption.Delayed
    ? { spousePreviouslyHired: value, spousePayOption: null }
    : { spousePreviouslyHired: value };

/**
 * Like a text field, a question shows its error only after the senior has left it, so a fresh
 * step is not covered in red. Moving between a group's own choices doesn't count as leaving.
 */
const useLeft = () => {
  const [left, setLeft] = useState(false);
  const handleBlur = (event: React.FocusEvent) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setLeft(true);
    }
  };
  return [left, handleBlur] as const;
};

/** The state and handlers behind NewStaffSpousePay. Call it before any early return. */
export const useNewStaffSpousePay = () => {
  const { calculation, newStaffSpouse, editing } = useSalaryCalculator();
  const saveField = useSaveField();
  const [payLeft, handlePayBlur] = useLeft();
  const [previouslyHiredLeft, handlePreviouslyHiredBlur] = useLeft();

  const answers = newStaffSpouse
    ? getSpouseAnswers(newStaffSpouse, calculation)
    : noSpouseAnswers;
  const { choice, previouslyHiredRequired, previouslyHiredAnswered } = answers;

  useRadioValidity('spousePayOption', !newStaffSpouse || !!choice);
  useRadioValidity(
    'spousePreviouslyHired',
    !previouslyHiredRequired || previouslyHiredAnswered,
  );

  const save = (attributes: Partial<SalaryRequestUpdateInput>) => {
    // The global error link shows a failed save
    saveField(attributes).catch(() => {});
  };

  const handlePreviouslyHired = (value: boolean) =>
    save(previouslyHiredUpdate(value, choice));

  return {
    ...answers,
    newStaffSpouse,
    editing,
    locked: !editing || answers.setByHr,
    showPayError: editing && payLeft && !choice,
    showPreviouslyHiredError:
      editing && previouslyHiredLeft && !previouslyHiredAnswered,
    save,
    handlePreviouslyHired,
    handlePayBlur,
    handlePreviouslyHiredBlur,
  };
};
