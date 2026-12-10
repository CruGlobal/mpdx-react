import { useCallback, useEffect, useState } from 'react';
import {
  GridCellModes,
  GridEventListener,
  useGridApiRef,
} from '@mui/x-data-grid';
import { selectEditInput } from './BaseGrid';

/**
 * One click opens an editable cell for typing (the grid's default needs a
 * double-click), and `openRowLabel` opens a row's name once the row is in the
 * grid. Pass the ids of the rows the grid currently shows.
 */
export const useCellEditing = (rowIds: string[]) => {
  const apiRef = useGridApiRef();
  const [rowToOpen, setRowToOpen] = useState<string | null>(null);

  const onCellClick = useCallback<GridEventListener<'cellClick'>>(
    (params) => {
      if (!params.isEditable || params.cellMode === GridCellModes.Edit) {
        return;
      }
      apiRef.current?.startCellEditMode({ id: params.id, field: params.field });
      selectEditInput();
    },
    [apiRef],
  );

  // Starting edit mode on a row the grid hasn't rendered yet throws, so wait
  // until the row is in the grid's rows
  const rowIsShown = rowToOpen !== null && rowIds.includes(rowToOpen);
  useEffect(() => {
    if (!rowIsShown || rowToOpen === null) {
      return;
    }
    setRowToOpen(null);
    // Don't take the cursor from a box the user has already opened
    if (document.activeElement instanceof HTMLInputElement) {
      return;
    }
    // Starting edit mode on a name the user can't change also throws
    if (!apiRef.current?.getCellParams(rowToOpen, 'label').isEditable) {
      return;
    }
    apiRef.current.startCellEditMode({ id: rowToOpen, field: 'label' });
    selectEditInput();
  }, [rowIsShown, rowToOpen, apiRef]);

  return { apiRef, onCellClick, openRowLabel: setRowToOpen };
};
