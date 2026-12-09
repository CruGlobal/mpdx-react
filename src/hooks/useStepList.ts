import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FormEnum,
  PageEnum,
} from 'src/components/HrTools/Shared/CalculationReports/Shared/sharedTypes';
import { Steps } from '../components/HrTools/Shared/CalculationReports/StepsList/StepsList';

export function useStepList(
  formType: FormEnum,
  type?: PageEnum,
  initialIndex?: number,
) {
  const { t } = useTranslation();
  const isEdit = type === PageEnum.Edit;

  const [currentIndex, setCurrentIndex] = useState(() =>
    typeof initialIndex === 'number' ? initialIndex : isEdit ? 1 : 0,
  );

  const [steps, setSteps] = useState<Steps[]>(() =>
    formType === FormEnum.MHA
      ? [
          {
            title: t('1. About this Form'),
            current: isEdit ? false : true,
            complete: isEdit ? true : false,
          },
          {
            title: t('2. Rent or Own?'),
            current: isEdit ? true : false,
            complete: false,
          },
          {
            title: isEdit ? t('3. Edit Your MHA') : t('3. Calculate Your MHA'),
            current: false,
            complete: false,
          },
          {
            title: t('4. Receipt'),
            current: false,
            complete: false,
          },
        ]
      : formType === FormEnum.SalaryCalc
        ? [
            {
              title: t('1. Effective Date'),
              current: true,
              complete: false,
            },
            {
              title: t('2. Your Information'),
              current: false,
              complete: false,
            },
            {
              title: t('3. Salary Calculation'),
              current: false,
              complete: false,
            },
            {
              title: t('4. Summary'),
              current: false,
              complete: false,
            },
            {
              title: t('5. Receipt'),
              current: false,
              complete: false,
            },
          ]
        : formType === FormEnum.NsSalaryCalc
          ? [
              {
                title: t('1. Your Information'),
                current: true,
                complete: false,
              },
              {
                title: t('2. Salary Calculation'),
                current: false,
                complete: false,
              },
              {
                title: t('3. Pay While Raising Support'),
                current: false,
                complete: false,
              },
              {
                title: t('4. Summary'),
                current: false,
                complete: false,
              },
              {
                title: t('5. Receipt'),
                current: false,
                complete: false,
              },
            ]
          : formType === FormEnum.AdditionalSalary
            ? [
                {
                  title: t('1. About this Form'),
                  current: true,
                  complete: false,
                },
                {
                  title: t('2. Complete Form'),
                  current: false,
                  complete: false,
                },
                {
                  title: t('3. Receipt'),
                  current: false,
                  complete: false,
                },
              ]
            : [],
  );

  const percentComplete = useMemo(
    () => ((currentIndex + 1) / steps.length) * 100,
    [currentIndex, steps.length],
  );

  const handleNextStep = useCallback(() => {
    const newIndex = currentIndex + 1;
    setSteps((prevSteps) =>
      prevSteps.map((step, index) => {
        if (index === currentIndex) {
          return {
            ...step,
            current: false,
            complete: true,
          };
        }

        if (index === newIndex) {
          return {
            ...step,
            current: true,
            complete: newIndex === prevSteps.length - 1 ? true : step.complete,
          };
        }
        return step;
      }),
    );
    setCurrentIndex(newIndex);
  }, [currentIndex]);

  const handlePreviousStep = useCallback(() => {
    const newIndex = currentIndex - 1;
    setSteps((prevSteps) =>
      prevSteps.map((step, index) => {
        if (index === currentIndex) {
          return { ...step, current: false };
        }

        if (index === newIndex) {
          return {
            ...step,
            current: true,
            complete: false,
          };
        }
        return step;
      }),
    );
    setCurrentIndex(newIndex);
  }, [currentIndex]);

  const resetSteps = useCallback(() => {
    setSteps((prevSteps) =>
      prevSteps.map((step, index) => ({
        ...step,
        current: index === 0,
        complete: false,
      })),
    );
    setCurrentIndex(0);
  }, []);

  const goToStep = useCallback((targetIndex: number) => {
    setSteps((prevSteps) =>
      prevSteps.map((step, index) => ({
        ...step,
        current: index === targetIndex,
        complete: index < targetIndex,
      })),
    );
    setCurrentIndex(targetIndex);
  }, []);

  return {
    steps,
    handleNextStep,
    handlePreviousStep,
    resetSteps,
    goToStep,
    currentIndex,
    percentComplete,
  };
}
