import React, { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import DoNotDisturbAltIcon from '@mui/icons-material/DoNotDisturbAlt';
import FunctionsIcon from '@mui/icons-material/Functions';
import InfoIcon from '@mui/icons-material/Info';
import ViewHeadlineIcon from '@mui/icons-material/ViewHeadline';
import {
  Box,
  Button,
  ButtonGroup,
  Card,
  FormHelperText,
  IconButton,
  TextField,
  Typography,
  styled,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  GridActionsCellItem,
  GridColDef,
  GridRenderCellParams,
  GridValidRowModel,
} from '@mui/x-data-grid';
import { DateTime } from 'luxon';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { useAutoSave } from 'src/components/Shared/Autosave/useAutosave';
import {
  PrimaryBudgetCategoryEnum,
  SubBudgetCategoryEnum,
} from 'src/graphql/types.generated';
import { useAccountListId } from 'src/hooks/useAccountListId';
import { useLocale } from 'src/hooks/useLocale';
import { currencyFormat } from 'src/lib/intlFormat';
import {
  getPrimaryCategoryRightPanel,
  getSubCategoryRightPanel,
} from '../../RightPanels/rightPanels';
import { BudgetFamilyFragment } from '../../Shared/GoalCalculation.generated';
import { useGoalCalculator } from '../../Shared/GoalCalculatorContext';
import { GoalCalculatorSection } from '../../Shared/GoalCalculatorSection';
import { getNewStaffBudgetCategory } from '../../Shared/getNewStaffBudgetCategory';
import { BaseGrid } from './BaseGrid';
import {
  UpdateSubBudgetCategoriesFragment,
  UpdateSubBudgetCategoriesFragmentDoc,
  useCreateSubBudgetCategoryMutation,
  useDeleteSubBudgetCategoryMutation,
  useUpdatePrimaryBudgetCategoryMutation,
  useUpdateSubBudgetCategoryMutation,
} from './GoalCalculatorGrid.generated';

const categoriesWithDefaults = [
  PrimaryBudgetCategoryEnum.MinistryAndMedicalMileage,
  PrimaryBudgetCategoryEnum.MinistryTravel,
  PrimaryBudgetCategoryEnum.MeetingsRetreatsConferences,
  PrimaryBudgetCategoryEnum.MealsAndPerDiem,
  PrimaryBudgetCategoryEnum.MinistryPartnerDevelopment,
  PrimaryBudgetCategoryEnum.SuppliesAndMaterials,
  PrimaryBudgetCategoryEnum.ReimbursableMedicalExpenses,
];

const StyledCard = styled(Card)(({ theme }) => ({
  borderRadius: theme.shape.borderRadius,
  paddingTop: theme.spacing(2),
}));

const ErrorCell = styled(Box)(({ theme }) => ({
  height: '100%',
  border: `2px solid ${theme.palette.error.main}`,
}));

interface GoalCalculatorGridProps {
  category: BudgetFamilyFragment['primaryBudgetCategories'][number];
  maxTotal?: number | null;
  promptText?: string;
}

export const GoalCalculatorGrid: React.FC<GoalCalculatorGridProps> = ({
  category,
  maxTotal,
  promptText,
}) => {
  const { t } = useTranslation();
  const locale = useLocale();
  const theme = useTheme();
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'));
  const { label: categoryName } = category;
  const accountListId = useAccountListId();
  const {
    setRightPanelContent,
    trackMutation,
    defaultTypeChanged,
    clearDefaultTypeChanged,
    isReadOnly,
    goalCalculationResult,
    isMutating,
  } = useGoalCalculator();

  const categoryType = category.category;

  const hasDefaultsForType = categoriesWithDefaults.includes(categoryType);

  const showLumpSum = categoryType !== PrimaryBudgetCategoryEnum.OutsideIncome;

  const gridData = useMemo(
    () =>
      category.subBudgetCategories.map((subCategory) => ({
        id: subCategory.id,
        label: subCategory.label,
        amount: subCategory.amount,
        canDelete: !subCategory.category,
        category: subCategory.category,
      })),
    [category.subBudgetCategories],
  );

  const totalAmount = gridData.reduce((sum, item) => sum + item.amount, 0);
  const [cellErrors, setCellErrors] = useState<
    Record<string, string | undefined>
  >({});
  // The latest saved lump sum. Switching to Line Item saves null, so only numbers
  // update it, and switching back to Lump Sum restores it.
  const [lumpSumValue, setLumpSumValue] = useState<number | null>(
    category.directInput ?? null,
  );
  // The message from a Lump Sum click whose amount failed directInputSchema
  const [toggleError, setToggleError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof category.directInput === 'number') {
      setLumpSumValue(category.directInput);
    }
  }, [category.directInput]);

  const [updatePrimaryBudgetCategory] =
    useUpdatePrimaryBudgetCategoryMutation();
  const [updateSubBudgetCategory] = useUpdateSubBudgetCategoryMutation();
  const [createSubBudgetCategory] = useCreateSubBudgetCategoryMutation();
  const [deleteSubBudgetCategory] = useDeleteSubBudgetCategoryMutation();

  // Yup validation schemas
  const directInputSchema = useMemo(() => {
    const amount = yup
      .number()
      .required(t('Total is required'))
      .min(0, t('Total must be positive'));

    return yup.object({
      amount:
        typeof maxTotal === 'number'
          ? amount.max(
              maxTotal ?? Infinity,
              t('Total must be less than {{max}}', {
                max: currencyFormat(maxTotal, 'USD', locale),
              }),
            )
          : amount,
    });
  }, [t, maxTotal, locale]);

  const subBudgetCategorySchema = useMemo(
    () =>
      yup.object({
        label: yup
          .string()
          .trim()
          .min(1, t('Label is required'))
          .max(100, t('Label must be less than 100 characters'))
          .required(t('Label is required')),
        amount: yup
          .number()
          .min(0, t('Amount must be positive'))
          .required(t('Amount is required')),
      }),
    [t],
  );

  const dataWithTotal = useMemo(
    () => [...gridData, { id: 'total', label: 'Total', amount: totalAmount }],
    [gridData, totalAmount],
  );

  const directInput = category.directInput !== null;

  // The line item grid's message when its total is over the max
  const lineItemMaxError =
    !directInput && typeof maxTotal === 'number' && totalAmount > maxTotal
      ? t('Total must be less than {{max}}', {
          max: currencyFormat(maxTotal, 'USD', locale),
        })
      : null;

  const updateDirectInput = (directInput: number | null) => {
    return trackMutation(() =>
      updatePrimaryBudgetCategory({
        variables: {
          input: {
            accountListId,
            attributes: {
              id: category.id,
              directInput,
            },
          },
        },
        optimisticResponse: {
          updatePrimaryBudgetCategory: {
            __typename: 'PrimaryBudgetCategoryUpdateMutationPayload',
            primaryBudgetCategory: {
              __typename: 'PrimaryBudgetCategory',
              id: category.id,
              directInput,
              updatedAt: DateTime.now().toISO(),
            },
          },
        },
      }),
    );
  };

  // Returns the directInputSchema message for an amount, or null when it passes
  const getLumpSumError = (amount: number): string | null => {
    try {
      directInputSchema.validateSync({ amount });
      return null;
    } catch (error) {
      return error instanceof yup.ValidationError ? error.message : null;
    }
  };

  const handleDirectInputToggle = (enableDirectInput: boolean) => {
    // Clear any validation errors when switching modes
    setCellErrors({});
    setToggleError(null);

    if (enableDirectInput) {
      // Switching to "Lump Sum" mode
      // Restore the latest saved lump sum, falling back to the line item total
      // when there isn't one or it fails the check (the max may have changed)
      const candidates =
        lumpSumValue === null ? [totalAmount] : [lumpSumValue, totalAmount];
      const amount = candidates.find(
        (candidate) => getLumpSumError(candidate) === null,
      );

      // Like the Total field, save nothing when the amount fails the check
      if (amount === undefined) {
        setToggleError(getLumpSumError(totalAmount));
        return;
      }

      // The global Apollo error link already shows and reports mutation errors.
      // Catch here and below so RUM doesn't also log an unhandled rejection.
      updateDirectInput(amount).catch(() => {});
    } else {
      // Switching to "Line Item" mode
      // Set directInput to null to indicate line item mode
      updateDirectInput(null).catch(() => {});
    }
  };

  // Update line item defaults when defaultType changes (user changed role/family size)
  useEffect(() => {
    // Read-only goals reject mutations, and their role/family size can't change anyways
    if (isReadOnly || !hasDefaultsForType) {
      return;
    }

    // Wait for the settings mutation to finish before repopulating. Changing role/family size
    // recomputes newStaffCalculations on the server, but the optimistic response still carries the
    // previous reference values; reading them mid-flight would seed the wrong defaults. Once the
    // mutation resolves the cache holds the freshly recomputed reference.
    if (!defaultTypeChanged || directInput || isMutating) {
      return;
    }

    const newDefaultValue = getNewStaffBudgetCategory(
      goalCalculationResult.data?.goalCalculation,
      categoryType,
    );

    gridData.forEach((row) => {
      if (row.category) {
        trackMutation(() =>
          updateSubBudgetCategory({
            variables: {
              input: {
                accountListId,
                attributes: {
                  id: row.id,
                  label: row.label,
                  amount: newDefaultValue,
                },
              },
            },
          }),
        ).catch(() => {});
      }
    });

    clearDefaultTypeChanged();
  }, [
    isReadOnly,
    hasDefaultsForType,
    defaultTypeChanged,
    directInput,
    isMutating,
    categoryType,
    goalCalculationResult.data,
    gridData,
    accountListId,
    trackMutation,
    updateSubBudgetCategory,
    clearDefaultTypeChanged,
  ]);

  const directInputProps = useAutoSave({
    value: category.directInput,
    saveValue: updateDirectInput,
    fieldName: 'amount',
    schema: directInputSchema,
    disabled: isReadOnly,
    saveOnChange: false,
  });
  const addExpense = () => {
    const tempId = `temp-${Date.now()}`;

    trackMutation(() =>
      createSubBudgetCategory({
        variables: {
          input: {
            accountListId,
            attributes: {
              primaryBudgetCategoryId: category.id,
              label: t('New Income'),
              amount: 0,
            },
          },
        },
        optimisticResponse: {
          createSubBudgetCategory: {
            __typename: 'SubBudgetCategoryCreateMutationPayload',
            subBudgetCategory: {
              __typename: 'SubBudgetCategory',
              id: tempId,
              label: t('New Income'),
              amount: 0,
              category: null,
              updatedAt: DateTime.now().toISO(),
            },
          },
        },
        update: (cache, { data }) => {
          const newItem = data?.createSubBudgetCategory?.subBudgetCategory;
          if (newItem) {
            cache.updateFragment<UpdateSubBudgetCategoriesFragment>(
              {
                id: `PrimaryBudgetCategory:${category.id}`,
                fragment: UpdateSubBudgetCategoriesFragmentDoc,
                fragmentName: 'UpdateSubBudgetCategories',
              },
              (data) => {
                return (
                  data && {
                    ...data,
                    subBudgetCategories: [...data.subBudgetCategories, newItem],
                  }
                );
              },
            );
          }
        },
      }),
    ).catch(() => {});
  };

  const handleDelete = (id: string | number) => {
    const rowId = id.toString();

    trackMutation(() =>
      deleteSubBudgetCategory({
        variables: {
          input: {
            accountListId,
            id: rowId,
          },
        },
        optimisticResponse: {
          deleteSubBudgetCategory: {
            __typename: 'SubBudgetCategoryDeleteMutationPayload',
            id: rowId,
          },
        },
        update: (cache, { data }) => {
          if (data?.deleteSubBudgetCategory?.id) {
            cache.updateFragment<UpdateSubBudgetCategoriesFragment>(
              {
                id: `PrimaryBudgetCategory:${category.id}`,
                fragment: UpdateSubBudgetCategoriesFragmentDoc,
                fragmentName: 'UpdateSubBudgetCategories',
              },
              (data) => {
                return (
                  data && {
                    ...data,
                    subBudgetCategories: data.subBudgetCategories.filter(
                      (cat) => cat.id !== rowId,
                    ),
                  }
                );
              },
            );
          }
        },
      }),
    ).catch(() => {});
  };

  const processRowUpdate = (newRow: GridValidRowModel) => {
    // Don't process the total row - it's read-only and calculated
    if (newRow.id === 'total') {
      return newRow;
    }

    // Extract the updated values from the grid row
    const rowId = newRow.id as string;
    const label = newRow.label as string;
    const amount = newRow.amount as number;

    try {
      // Validate the updated row data using yup schema
      subBudgetCategorySchema.validateSync({ label, amount });

      // Clear any existing validation errors for this row since validation passed
      setCellErrors((prev) => {
        const updated = { ...prev };
        delete updated[`${rowId}-label`];
        delete updated[`${rowId}-amount`];
        return updated;
      });

      trackMutation(() =>
        updateSubBudgetCategory({
          variables: {
            input: {
              accountListId,
              attributes: {
                id: rowId,
                label,
                amount,
              },
            },
          },
          optimisticResponse: {
            updateSubBudgetCategory: {
              __typename: 'SubBudgetCategoryUpdateMutationPayload',
              subBudgetCategory: {
                __typename: 'SubBudgetCategory',
                id: rowId,
                label,
                amount,
                updatedAt: DateTime.now().toISO(),
              },
            },
          },
        }),
      ).catch(() => {});
    } catch (error) {
      // Handle validation errors from yup schema
      if (error instanceof yup.ValidationError) {
        // Set validation errors in state to display in the UI
        setCellErrors((prev) => ({
          ...prev,
          [`${rowId}-${error.path}`]: error.message,
        }));
      }
    }

    // Return the updated row data for the grid to display
    return newRow;
  };

  const renderLabelCell = (params: GridRenderCellParams) => {
    const rowCategory = params.row.category as SubBudgetCategoryEnum | null;
    const rightPanelContent = rowCategory
      ? getSubCategoryRightPanel(rowCategory)
      : null;

    const content = (
      <Box
        sx={{ display: 'flex', alignItems: 'center', gap: 1, height: '100%' }}
      >
        {/* Long names end in an ellipsis so the info button stays in view.
            Phones wrap them onto a second line first. */}
        <Box
          component="span"
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            ...(isPhone && {
              display: '-webkit-box',
              WebkitBoxOrient: 'vertical',
              WebkitLineClamp: 2,
              whiteSpace: 'normal',
              lineHeight: theme.typography.body2.lineHeight,
            }),
          }}
        >
          {params.value}
        </Box>
        {rightPanelContent && (
          <IconButton
            onClick={() => setRightPanelContent(rightPanelContent)}
            aria-label={t('Show additional info')}
          >
            <InfoIcon fontSize="small" />
          </IconButton>
        )}
      </Box>
    );

    return content;
  };

  const renderAmountCell = (params: GridRenderCellParams) => {
    const cellKey = `${params.id}-amount`;
    const hasError = cellErrors[cellKey];
    const formattedValue = currencyFormat(params.value, 'USD', locale);

    if (hasError) {
      return <ErrorCell title={hasError}>{formattedValue}</ErrorCell>;
    }

    return formattedValue;
  };

  // Phones drop the desktop minimums so name, amount and delete fit on one row,
  // with the name getting about 2/3 of the room. Amount keeps 84px for totals
  // like $12,345.67. Use numbers, not undefined, because the grid keeps the old
  // value when the new one is undefined.
  const columns: GridColDef[] = [
    {
      field: 'label',
      headerName: t('Expense Name'),
      flex: isPhone ? 2 : 1,
      minWidth: isPhone ? 0 : 200,
      editable: true,
      renderCell: renderLabelCell,
    },
    {
      field: 'amount',
      headerName: t('Amount'),
      flex: 1,
      minWidth: isPhone ? 84 : 150,
      editable: true,
      type: 'number',
      align: 'center',
      headerAlign: 'center',
      renderCell: renderAmountCell,
    },
    // Read-only goals have no row actions, so omit the actions column entirely
    ...(isReadOnly
      ? []
      : ([
          {
            field: 'actions',
            type: 'actions',
            headerName: '',
            // On phones the button fills the column as a 44px tap target. The
            // minWidth overrides the grid's 50px default.
            width: isPhone ? 44 : 60,
            minWidth: 44,
            getActions: (params) => {
              // Don't show delete action for total row
              if (params.id === 'total') {
                return [];
              }

              if (!params.row.canDelete) {
                return [
                  <GridActionsCellItem
                    key="forbidden"
                    icon={<DoNotDisturbAltIcon />}
                    label="forbidden"
                    disabled
                    showInMenu={false}
                    size={isPhone ? 'large' : 'small'}
                  />,
                ];
              }

              return [
                <GridActionsCellItem
                  key="delete"
                  icon={<DeleteIcon />}
                  label="Delete"
                  onClick={() => handleDelete(params.id)}
                  showInMenu={false}
                  size={isPhone ? 'large' : 'small'}
                />,
              ];
            },
          },
        ] satisfies GridColDef[])),
  ];

  return (
    <GoalCalculatorSection
      title={categoryName}
      titleExtra={
        <ButtonGroup>
          {showLumpSum && (
            <Button
              variant={directInput ? 'contained' : 'outlined'}
              size="small"
              onClick={() => handleDirectInputToggle(true)}
              startIcon={<FunctionsIcon />}
              disabled={isReadOnly}
              aria-pressed={directInput}
            >
              {t('Lump Sum')}
            </Button>
          )}
          <Button
            size="small"
            variant={!directInput ? 'contained' : 'outlined'}
            onClick={() => handleDirectInputToggle(false)}
            startIcon={<ViewHeadlineIcon />}
            disabled={isReadOnly}
            aria-pressed={!directInput}
          >
            {t('Line Item')}
          </Button>
        </ButtonGroup>
      }
      rightPanelContent={
        getPrimaryCategoryRightPanel(category.category) ?? undefined
      }
    >
      {promptText && <Typography sx={{ mb: 2 }}>{promptText}</Typography>}

      <StyledCard>
        {directInput ? (
          <Box sx={{ p: 2 }}>
            <TextField
              {...directInputProps}
              fullWidth
              size="small"
              label={t('Total')}
              type="number"
              sx={{ mb: 2 }}
            />
          </Box>
        ) : (
          <>
            <Button
              variant="text"
              onClick={addExpense}
              size="small"
              startIcon={<AddIcon />}
              disabled={isReadOnly}
            >
              {t('Add Line Item')}
            </Button>

            <BaseGrid
              rows={dataWithTotal}
              columns={columns}
              // Taller phone rows hold the 44px delete button
              {...(isPhone && {
                rowHeight: 48,
                sx: { '.MuiDataGrid-cell[data-field="actions"]': { p: 0 } },
              })}
              processRowUpdate={processRowUpdate}
              isCellEditable={(params) => {
                // Read-only goals reject all edits
                if (isReadOnly) {
                  return false;
                }
                // Don't allow editing the total row or label field when canDelete is false
                if (params.id === 'total') {
                  return false;
                }
                if (params.field === 'label' && !params.row.canDelete) {
                  return false;
                }
                return true;
              }}
            />
          </>
        )}
      </StyledCard>

      {Object.keys(cellErrors).length > 0 &&
        Object.entries(cellErrors).map(([cellKey, error]) => (
          <FormHelperText key={cellKey} error sx={{ mb: 0.5 }}>
            {error}
          </FormHelperText>
        ))}
      {lineItemMaxError && (
        <FormHelperText error sx={{ mb: 0.5 }}>
          {lineItemMaxError}
        </FormHelperText>
      )}
      {/* Skip the toggle's message when the line item one already says the same */}
      {toggleError && toggleError !== lineItemMaxError && (
        <FormHelperText error sx={{ mb: 0.5 }}>
          {toggleError}
        </FormHelperText>
      )}
    </GoalCalculatorSection>
  );
};
