import React, { useEffect, useState } from 'react';
import { mdiAccountSearch } from '@mdi/js';
import Icon from '@mdi/react';
import Close from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import {
  CircularProgress,
  IconButton,
  InputAdornment,
  SxProps,
  TextField,
  Theme,
  Tooltip,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { PageEnum } from 'src/components/Shared/Header/ListHeader';

export interface SearchBoxProps {
  onChange: (searchTerm: string) => void;
  searchTerm?: string | string[];
  placeholder?: string;
  showContactSearchIcon: boolean;
  page?: PageEnum;
  toolTipText?: string;
  sx?: SxProps<Theme>;
  // Shows a spinner in the field while the search this box drives is in flight. The debounced
  // re-fetch it triggers can take a few seconds with nothing else nearby indicating that, which
  // reads as a broken search and invites rage clicks (safety-net monitor 312883915).
  loading?: boolean;
}

const SearchInput = styled(TextField)(() => ({
  '& .MuiInputBase-root': {
    height: 48,
  },
}));

export const SearchBox: React.FC<SearchBoxProps> = ({
  onChange,
  searchTerm,
  placeholder,
  showContactSearchIcon,
  page,
  toolTipText,
  sx,
  loading,
}) => {
  const { t } = useTranslation();
  const [currentSearchTerm, setSearchTerm] = useState(searchTerm ?? '');

  useEffect(() => {
    if (!searchTerm) {
      setSearchTerm('');
    }
  }, [searchTerm]);

  const handleOnChange = (searchTerm: string) => {
    setSearchTerm(searchTerm);
    onChange(searchTerm);
  };

  return (
    <Tooltip
      arrow
      title={
        toolTipText
          ? toolTipText
          : page === PageEnum.Task
            ? t('Search by subject, tags, contact name, or comments')
            : t('Search by name, phone, email, or partner #')
      }
    >
      <SearchInput
        size="small"
        variant="outlined"
        sx={[
          { width: { sm: '27ch', md: '31ch' } },
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
        onChange={(e) => handleOnChange(e.target.value)}
        placeholder={placeholder ?? t('Search')}
        value={currentSearchTerm}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              {showContactSearchIcon ? (
                <Icon path={mdiAccountSearch} size={1} />
              ) : (
                <SearchIcon />
              )}
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              {loading && (
                <CircularProgress
                  color="primary"
                  size={16}
                  sx={{ marginRight: currentSearchTerm ? 1 : 0 }}
                  data-testid="SearchInputLoadingSpinner"
                />
              )}
              {currentSearchTerm && (
                <IconButton
                  onClick={() => handleOnChange('')}
                  data-testid="SearchInputCloseButton"
                >
                  <Close
                    titleAccess={t('Close')}
                    sx={{
                      width: 14,
                      height: 14,
                      color: 'text.primary',
                    }}
                  />
                </IconButton>
              )}
            </InputAdornment>
          ),
        }}
      />
    </Tooltip>
  );
};
