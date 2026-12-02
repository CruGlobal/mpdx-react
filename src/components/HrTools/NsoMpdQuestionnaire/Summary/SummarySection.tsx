import React from 'react';
import {
  Box,
  Button,
  Divider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { styled, useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';

const StyledStack = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: theme.spacing(1),
}));

export interface SummaryRow {
  label: string;
  value: React.ReactNode;
  required?: boolean;
  /** A short line shown under the value. */
  note?: string;
}

interface SummarySectionProps {
  title: string;
  rows: SummaryRow[];
  /** Omit to hide the Edit button, e.g. on a submitted questionnaire. */
  onEdit?: () => void;
}

export const SummarySection: React.FC<SummarySectionProps> = ({
  title,
  rows,
  onEdit,
}) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <Box>
      <StyledStack>
        <Typography variant="h6">{title}</Typography>
        {onEdit && (
          <Button
            size="small"
            onClick={onEdit}
            aria-label={t('Edit {{section}}', { section: title })}
          >
            {t('Edit')}
          </Button>
        )}
      </StyledStack>
      <Table size="small" sx={{ tableLayout: 'fixed' }}>
        <TableHead>
          <TableRow>
            <TableCell
              sx={{ width: '40%', color: theme.palette.mpdxBlue.main }}
            >
              {t('Category')}
            </TableCell>
            <TableCell sx={{ color: theme.palette.mpdxBlue.main }}>
              {t('Value')}
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.label}>
              <TableCell
                component="th"
                scope="row"
                sx={{ fontWeight: 'medium' }}
              >
                {row.label}
              </TableCell>
              <TableCell>
                {row.value ?? (
                  <Typography
                    component="span"
                    variant="body2"
                    fontStyle="italic"
                    sx={{
                      color: row.required
                        ? theme.palette.error.main
                        : theme.palette.text.secondary,
                    }}
                  >
                    {t('No value provided')}
                  </Typography>
                )}
                {row.note && (
                  <Typography
                    variant="body2"
                    sx={{ color: theme.palette.text.secondary }}
                  >
                    {row.note}
                  </Typography>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Divider sx={{ mx: -4, mt: 4 }} />
    </Box>
  );
};
