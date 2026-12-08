import { render } from '@testing-library/react';
import { OpenStreetMapCredit } from './OpenStreetMapCredit';

describe('OpenStreetMapCredit', () => {
  it('credits the geodata to OpenStreetMap contributors', () => {
    const { container } = render(<OpenStreetMapCredit />);

    expect(container).toHaveTextContent(
      'Geodata © OpenStreetMap contributors',
    );
  });

  it('links OpenStreetMap contributors to the copyright page in a new tab', () => {
    const { getByRole } = render(<OpenStreetMapCredit />);

    const link = getByRole('link', { name: 'OpenStreetMap contributors' });
    expect(link).toHaveAttribute(
      'href',
      'https://www.openstreetmap.org/copyright',
    );
    expect(link).toHaveAttribute('target', '_blank');
    expect(link.getAttribute('rel')?.split(' ')).toEqual(
      expect.arrayContaining(['noopener', 'noreferrer']),
    );
  });

  it('leaves the word Geodata outside the link', () => {
    const { getByRole } = render(<OpenStreetMapCredit />);

    expect(getByRole('link')).not.toHaveTextContent('Geodata');
  });
});
