import React from 'react';
import { styled } from '@mui/material';
import {
  DataGrid,
  DataGridProps,
  GridCellEditStartReasons,
} from '@mui/x-data-grid';

const StyledDataGrid = styled(DataGrid)({
  border: 'none',
  '.MuiDataGrid-columnHeaderTitle': {
    fontWeight: 'bold',
  },
  '.MuiDataGrid-columnSeparator': {
    display: 'none',
  },
  '.MuiDataGrid-cell[data-field="actions"]': {
    '&:focus': {
      outline: 'none',
    },
    '.MuiDataGrid-actionsCell': {
      opacity: 0,
      transition: 'opacity 0.2s ease-in-out',
      // Touch users can't hover, so show the actions whenever a touchscreen is
      // available. Disabled actions can't be tapped, so they stay hidden.
      '@media (any-pointer: coarse)': {
        opacity: 1,
        '.Mui-disabled': {
          visibility: 'hidden',
        },
      },
    },
  },
  '.MuiDataGrid-row:hover .MuiDataGrid-cell[data-field="actions"]': {
    opacity: 1,
    '.MuiDataGrid-actionsCell': {
      opacity: 1,
    },
  },
  '.MuiDataGrid-row[data-id="total"]': {
    fontWeight: 'bold',
    '&:hover': {
      backgroundColor: 'transparent',
    },
    '&:focus': {
      backgroundColor: 'transparent',
      outline: 'none',
    },
  },
  '.MuiDataGrid-row[data-id="total"] .MuiDataGrid-cell': {
    '&:focus': {
      backgroundColor: 'transparent',
      outline: 'none',
    },
  },
  // A row that was just added is shown optimistically under a temporary id
  // until its create mutation returns; clicking it before then is a no-op
  // (see useCellEditing/isCellEditable), which otherwise looks identical to a
  // normal editable cell and invites repeated clicking. Mark it busy instead.
  '.GoalCalculatorGrid-pendingCell': {
    cursor: 'progress',
    opacity: 0.6,
  },
});

// How many animation frames to wait for the edit input to take focus
const FRAMES_TO_WAIT_FOR_FOCUS = 5;

const selectFocusedInput = (framesLeft: number): void => {
  requestAnimationFrame(() => {
    const input = document.activeElement;
    if (!(input instanceof HTMLInputElement)) {
      if (framesLeft > 1) {
        selectFocusedInput(framesLeft - 1);
      }
      return;
    }
    if (input.type !== 'number') {
      input.select();
      return;
    }
    input.type = 'text';
    input.setSelectionRange(0, input.value.length);
    input.type = 'number';
  });
};

/**
 * Select all of the text in the cell editor that has focus, so typing replaces
 * it. Browsers reject setSelectionRange on input type="number", so number
 * inputs are flipped to type="text" while selecting. MUI mounts and focuses the
 * edit input after edit mode starts, sometimes a frame or more later, so this
 * checks once per animation frame, for up to a few frames, until an input has
 * focus. If none does, it does nothing.
 */
export const selectEditInput = (): void => {
  selectFocusedInput(FRAMES_TO_WAIT_FOR_FOCUS);
};

// An edit started by typing, pasting or deleting already holds what the user
// typed, so selecting it would let the next key replace the first one
const typedEditStarts = new Set<string | undefined>([
  GridCellEditStartReasons.printableKeyDown,
  GridCellEditStartReasons.pasteKeyDown,
  GridCellEditStartReasons.deleteKeyDown,
]);

const selectAllOnEditStart: DataGridProps['onCellEditStart'] = (params) => {
  if (typedEditStarts.has(params.reason)) {
    return;
  }
  selectEditInput();
};

export const BaseGrid: React.FC<DataGridProps> = (props) => {
  return (
    <StyledDataGrid
      hideFooter
      disableRowSelectionOnClick
      disableColumnSorting
      disableColumnMenu
      hideFooterSelectedRowCount
      rowHeight={38}
      columnHeaderHeight={38}
      isCellEditable={(params) => params.id !== 'total'}
      isRowSelectable={(params) => params.id !== 'total'}
      onCellEditStart={selectAllOnEditStart}
      {...props}
    />
  );
};
