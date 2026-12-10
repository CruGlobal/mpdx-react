import { MouseEvent, useCallback, useRef } from 'react';

interface UseSelectOnClickResult {
  onMouseDown: (event: MouseEvent<HTMLElement>) => void;
  onClick: (event: MouseEvent<HTMLElement>) => void;
}

/**
 * Select a text field's whole value on the click that first focuses it, so typing replaces the
 * value. Clicks inside an already focused field, keyboard focus, and drag selections are left
 * alone. Spread the handlers onto the TextField root.
 */
export const useSelectOnClick = (): UseSelectOnClickResult => {
  const focusedByClick = useRef(false);

  const onMouseDown = useCallback((event: MouseEvent<HTMLElement>) => {
    const input = event.currentTarget.querySelector('input');
    focusedByClick.current = !!input && input !== document.activeElement;
  }, []);

  const onClick = useCallback((event: MouseEvent<HTMLElement>) => {
    if (!focusedByClick.current) {
      return;
    }
    focusedByClick.current = false;

    // Select on click instead of focus because the browser places the caret on mouseup, which
    // would undo a selection made on focus
    const input = event.currentTarget.querySelector('input');
    if (input && input.selectionStart === input.selectionEnd) {
      input.select();
    }
  }, []);

  return { onMouseDown, onClick };
};
