import { useCallback } from 'react';
import {
  NsSalaryAttributes,
  useNsSalaryCalculator,
} from '../NsSalaryCalculatorContext';

/** Save fields on the new staff request, skipping the save when nothing changed */
export const useNsSaveField = () => {
  const { request, saveAttributes } = useNsSalaryCalculator();

  return useCallback(
    async (attributes: NsSalaryAttributes) => {
      if (!request) {
        return;
      }

      const unchanged = Object.keys(attributes).every(
        (key) =>
          request[key as keyof NsSalaryAttributes] ===
          attributes[key as keyof NsSalaryAttributes],
      );
      if (unchanged) {
        return;
      }

      return saveAttributes(attributes);
    },
    [request, saveAttributes],
  );
};
