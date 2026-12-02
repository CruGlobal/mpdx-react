import { ThemeProvider } from '@mui/material/styles';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useAdditionalSalaryRequest } from 'src/components/HrTools/AdditionalSalaryRequest/Shared/AdditionalSalaryRequestContext';
import { AvailableBalanceTooltip } from 'src/components/HrTools/AdditionalSalaryRequest/SharedComponents/AvailableBalanceTooltip';
import theme from 'src/theme';

// MPDX-10437: the Additional Salary Request available balance icon shows one
// tooltip (no SVG <title>) and keeps its screen reader name.

jest.mock(
  'src/components/HrTools/AdditionalSalaryRequest/Shared/AdditionalSalaryRequestContext',
  () => ({
    useAdditionalSalaryRequest: jest.fn(),
  }),
);

const mockUseAdditionalSalaryRequest =
  useAdditionalSalaryRequest as jest.MockedFunction<
    typeof useAdditionalSalaryRequest
  >;

const iconName = 'How the amount available for this request is calculated';

const renderIcon = () => {
  mockUseAdditionalSalaryRequest.mockReturnValue({
    hcmLoading: false,
    requestData: {
      latestAdditionalSalaryRequest: {
        calculations: { staffAccountBalance: 1500 },
      },
    },
  } as unknown as ReturnType<typeof useAdditionalSalaryRequest>);

  return render(
    <ThemeProvider theme={theme}>
      <AvailableBalanceTooltip />
    </ThemeProvider>,
  );
};

describe('MPDX-10437 Additional Salary Request available balance icon', () => {
  it('AC4: has no SVG <title>, so the browser shows no native tooltip', () => {
    const { getByRole, container } = renderIcon();
    const icon = getByRole('img', { name: iconName });

    expect(icon.querySelector('title')).toBeNull();
    expect(container.querySelector('svg title')).toBeNull();
    // A title attribute draws a native tooltip too
    expect(icon).not.toHaveAttribute('title');
    expect(container.querySelector('[title]')).toBeNull();
  });

  it('AC5: is named "How the amount available..." and shows one breakdown tooltip on hover', async () => {
    const { getByRole, findByRole, getAllByRole } = renderIcon();
    const icon = getByRole('img', { name: iconName });

    expect(icon).toHaveAttribute('aria-label', iconName);
    expect(icon).not.toHaveAttribute('aria-hidden', 'true');

    userEvent.hover(icon);

    const tooltip = await findByRole('tooltip');
    expect(tooltip).toHaveTextContent('Primary balance of $1,500.00');
    expect(getAllByRole('tooltip')).toHaveLength(1);

    // The breakdown describes the icon and does not replace its name
    expect(icon).toHaveAccessibleName(iconName);
    expect(icon).toHaveAccessibleDescription(
      expect.stringContaining('Primary balance of $1,500.00'),
    );
  });
});
