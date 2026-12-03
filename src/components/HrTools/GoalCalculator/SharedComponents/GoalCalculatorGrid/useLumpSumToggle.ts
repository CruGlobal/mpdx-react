import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { useLocale } from 'src/hooks/useLocale';
import { currencyFormat } from 'src/lib/intlFormat';

interface UseLumpSumToggleOptions {
  /** The category's saved lump sum, or null in Line Item mode */
  directInput?: number | null;
  /** The line item total */
  totalAmount: number;
  maxTotal?: number | null;
  /** The Total field's check */
  directInputSchema: yup.Schema;
  /** Saves a lump sum, or null to switch to Line Item */
  saveDirectInput: (directInput: number | null) => Promise<unknown>;
}

interface UseLumpSumToggleResult {
  /** Switches to Lump Sum (true) or Line Item (false) */
  toggleLumpSum: (enableDirectInput: boolean) => void;
  /** The line item grid's "over the max" message, unless toggleError says the same */
  lineItemMaxError: string | null;
  /** The message from a Lump Sum click whose amount failed directInputSchema */
  toggleError: string | null;
}

export const useLumpSumToggle = ({
  directInput,
  totalAmount,
  maxTotal,
  directInputSchema,
  saveDirectInput,
}: UseLumpSumToggleOptions): UseLumpSumToggleResult => {
  const { t } = useTranslation();
  const locale = useLocale();

  // The latest saved lump sum. Switching to Line Item saves null, so only numbers
  // update it, and switching back to Lump Sum restores it.
  const [lumpSumValue, setLumpSumValue] = useState<number | null>(
    directInput ?? null,
  );
  const [toggleError, setToggleError] = useState<string | null>(null);

  // Round to cents so line items that add up to the max, such as
  // 26.35 + 7.77 + 15.88 = 50.00000000000001, still pass the max check
  const roundedTotal = Math.round(totalAmount * 100) / 100;

  useEffect(() => {
    if (typeof directInput === 'number') {
      setLumpSumValue(directInput);
    }
  }, [directInput]);

  // A new line item total may fix the amount the message is about
  useEffect(() => {
    setToggleError(null);
  }, [totalAmount]);

  // Returns the directInputSchema message for an amount, or null when it passes
  const getLumpSumError = (amount: number): string | null => {
    try {
      directInputSchema.validateSync({ amount });
      return null;
    } catch (error) {
      return error instanceof yup.ValidationError ? error.message : null;
    }
  };

  const toggleLumpSum = (enableDirectInput: boolean) => {
    setToggleError(null);

    // The global Apollo error link already shows and reports mutation errors.
    // Catch here and below so RUM doesn't also log an unhandled rejection.
    if (!enableDirectInput) {
      saveDirectInput(null).catch(() => {});
      return;
    }

    // Restore the latest saved lump sum, falling back to the line item total
    // when there isn't one or it fails the check (the max may have changed)
    const candidates =
      lumpSumValue === null ? [roundedTotal] : [lumpSumValue, roundedTotal];
    const amount = candidates.find(
      (candidate) => getLumpSumError(candidate) === null,
    );

    // Like the Total field, save nothing when the amount fails the check
    if (amount === undefined) {
      setToggleError(getLumpSumError(roundedTotal));
      return;
    }
    saveDirectInput(amount).catch(() => {});
  };

  const maxError =
    typeof maxTotal === 'number' && roundedTotal > maxTotal
      ? t('Total must be less than {{max}}', {
          max: currencyFormat(maxTotal, 'USD', locale),
        })
      : null;
  const lineItemMaxError = directInput === null ? maxError : null;

  return {
    toggleLumpSum,
    // When both messages match, toggleError shows in place of the line item one,
    // so the message shows once and a blocked click is still announced
    lineItemMaxError:
      lineItemMaxError === toggleError ? null : lineItemMaxError,
    toggleError,
  };
};
