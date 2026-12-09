import React, { forwardRef } from 'react';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { MenuItem, MenuItemProps, Tooltip } from '@mui/material';

interface MadeByMenuItemProps extends MenuItemProps {
  tooltip?: string;
}

// The Select shows the chosen item's children as its value, so the info icon stays outside children.
export const MadeByMenuItem = forwardRef<HTMLLIElement, MadeByMenuItemProps>(
  ({ tooltip, children, ...props }, ref) => {
    if (!tooltip) {
      return (
        <MenuItem ref={ref} {...props}>
          {children}
        </MenuItem>
      );
    }

    return (
      <Tooltip title={tooltip} placement="right" describeChild>
        <MenuItem ref={ref} {...props} sx={{ gap: 1 }}>
          {children}
          <InfoOutlinedIcon
            aria-hidden
            fontSize="small"
            sx={{ ml: 'auto', color: 'mpdxBlue.main' }}
          />
        </MenuItem>
      </Tooltip>
    );
  },
);
MadeByMenuItem.displayName = 'MadeByMenuItem';
