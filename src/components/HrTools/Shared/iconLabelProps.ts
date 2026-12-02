/**
 * Names an icon that sits inside a Tooltip. Use this, not `titleAccess`: its
 * SVG <title> shows a second, native tooltip. Without `titleAccess` SvgIcon
 * sets `aria-hidden`, so the role and `aria-hidden={false}` keep the name.
 */
export const iconLabelProps = (label: string) =>
  ({ role: 'img', 'aria-hidden': false, 'aria-label': label }) as const;
