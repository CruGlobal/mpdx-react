import { useEffect } from 'react';
import { GoogleMapProps } from '@react-google-maps/api';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import {
  ContactsContext,
  ContactsType,
} from 'src/components/Contacts/ContactsContext/ContactsContext';
import { ContactsMap } from 'src/components/Contacts/ContactsMap/ContactsMap';
import { Coordinates } from 'src/components/Contacts/ContactsMap/coordinates';
import { ContactPanelProvider } from 'src/components/Shared/ContactPanelProvider/ContactPanelProvider';

// MPDX-10422: the contacts map credits OpenStreetMap for the pin locations.

const mockUseJsApiLoader = jest.fn();

// Stands in for Google placing a control on the page: every element pushed to
// map.controls[position] lands in the document, and we remember the position.
const controlPositions = new Map<HTMLElement, number>();
let controlHost: HTMLDivElement;

const makeControls = () => {
  const controls: Record<number, unknown> = {};
  for (let position = 1; position <= 30; position++) {
    const items: HTMLElement[] = [];
    controls[position] = {
      push: (el: HTMLElement) => {
        controlPositions.set(el, position);
        controlHost.appendChild(el);
        items.push(el);
        return items.length;
      },
      getLength: () => items.length,
      getAt: (i: number) => items[i],
      getArray: () => [...items],
      indexOf: (el: HTMLElement) => items.indexOf(el),
      removeAt: (i: number) => {
        const [el] = items.splice(i, 1);
        el?.remove();
        controlPositions.delete(el);
        return el;
      },
      clear: () => {
        items.splice(0).forEach((el) => {
          el.remove();
          controlPositions.delete(el);
        });
      },
    };
  }
  return controls;
};

const mockMakeMap = () => ({ fitBounds: jest.fn(), controls: makeControls() });

jest.mock('@react-google-maps/api', () => ({
  useJsApiLoader: () => mockUseJsApiLoader(),
  GoogleMap: (props: GoogleMapProps) => {
    useEffect(() => {
      props.onLoad?.(mockMakeMap() as unknown as google.maps.Map);
    }, []);
    return null;
  },
}));

class MockLatLngBounds {
  points = 0;
  extend() {
    this.points++;
    return this;
  }
  isEmpty() {
    return this.points === 0;
  }
  equals() {
    return false;
  }
}

const BOTTOM_RIGHT = 12;

const contact = (id: string, lat: number, lng: number): Coordinates => ({
  id,
  name: `Contact ${id}`,
  avatar: '',
  lat,
  lng,
});

const TestComponent: React.FC<{ mapData: Coordinates[] }> = ({ mapData }) => (
  <TestRouter>
    <GqlMockedProvider>
      <ContactPanelProvider>
        <ContactsContext.Provider
          value={
            {
              mapData,
              mapRef: { current: null },
              selected: null,
              setSelected: jest.fn(),
            } as unknown as ContactsType
          }
        >
          <ContactsMap />
        </ContactsContext.Provider>
      </ContactPanelProvider>
    </GqlMockedProvider>
  </TestRouter>
);

// Extra screen-reader text after the visible words is allowed.
const creditName = /^OpenStreetMap contributors/;

describe('MPDX-10422 OpenStreetMap credit on the contacts map', () => {
  beforeEach(() => {
    mockUseJsApiLoader.mockReturnValue({ isLoaded: true });
    controlPositions.clear();
    controlHost = document.createElement('div');
    document.body.appendChild(controlHost);
    window.google = {
      maps: {
        LatLngBounds: MockLatLngBounds,
        ControlPosition: {
          TOP_LEFT: 1,
          TOP_CENTER: 2,
          TOP_RIGHT: 3,
          LEFT_CENTER: 4,
          LEFT_TOP: 5,
          LEFT_BOTTOM: 6,
          RIGHT_TOP: 7,
          RIGHT_CENTER: 8,
          RIGHT_BOTTOM: 9,
          BOTTOM_LEFT: 10,
          BOTTOM_CENTER: 11,
          BOTTOM_RIGHT,
        },
      },
    } as unknown as typeof google;
  });

  afterEach(() => {
    controlHost.remove();
    // @ts-expect-error Clean up the fake Google Maps API
    delete window.google;
  });

  it('AC1: shows "Geodata © OpenStreetMap contributors" once the map loads', async () => {
    const { findByRole } = render(
      <TestComponent mapData={[contact('1', 10, 20)]} />,
    );

    const link = await findByRole('link', { name: creditName });
    const credit = [...controlPositions.keys()].find((el) => el.contains(link));
    expect(credit).toHaveTextContent('Geodata © OpenStreetMap contributors');
  });

  it('AC2: links to the OpenStreetMap copyright page in a new tab without the opener', async () => {
    const { findByRole } = render(
      <TestComponent mapData={[contact('1', 10, 20)]} />,
    );

    const link = await findByRole('link', { name: creditName });
    expect(link).toHaveAttribute(
      'href',
      'https://www.openstreetmap.org/copyright',
    );
    expect(link).toHaveAttribute('target', '_blank');
    const rel = (link.getAttribute('rel') ?? '').split(/\s+/);
    expect(rel).toEqual(expect.arrayContaining(['noopener', 'noreferrer']));
  });

  it('AC3: is a Google Maps control at the bottom-right position', async () => {
    const { findByRole } = render(
      <TestComponent mapData={[contact('1', 10, 20)]} />,
    );

    const link = await findByRole('link', { name: creditName });
    const holders = [...controlPositions.entries()].filter(([el]) =>
      el.contains(link),
    );
    expect(holders).toHaveLength(1);
    expect(holders[0][1]).toBe(BOTTOM_RIGHT);
  });

  it('AC4: shows even when no contact has a location', async () => {
    const { findByRole } = render(<TestComponent mapData={[]} />);

    expect(await findByRole('link', { name: creditName })).toBeInTheDocument();
  });

  it('shows one credit after the contacts change', async () => {
    const { findByRole, getAllByRole, rerender } = render(
      <TestComponent mapData={[contact('1', 10, 20)]} />,
    );
    await findByRole('link', { name: creditName });

    rerender(
      <TestComponent mapData={[contact('1', 10, 20), contact('2', 30, 40)]} />,
    );
    expect(getAllByRole('link', { name: creditName })).toHaveLength(1);
    expect(
      [...controlPositions.keys()].filter((el) =>
        el.textContent?.includes('OpenStreetMap'),
      ),
    ).toHaveLength(1);
  });

  it('AC5: is not shown while the map is loading', () => {
    mockUseJsApiLoader.mockReturnValue({ isLoaded: false });
    const { queryByRole, getByRole } = render(
      <TestComponent mapData={[contact('1', 10, 20)]} />,
    );

    expect(getByRole('progressbar')).toBeInTheDocument();
    expect(queryByRole('link', { name: creditName })).not.toBeInTheDocument();
  });

  it('AC5: is not shown when Google Maps fails to load', () => {
    mockUseJsApiLoader.mockReturnValue({
      isLoaded: false,
      loadError: new Error('Google Maps failed to load'),
    });
    const { queryByRole } = render(
      <TestComponent mapData={[contact('1', 10, 20)]} />,
    );

    expect(queryByRole('link', { name: creditName })).not.toBeInTheDocument();
  });

  it('AC6: the link can be reached with the keyboard', async () => {
    const { findByRole } = render(
      <TestComponent mapData={[contact('1', 10, 20)]} />,
    );

    const link = await findByRole('link', { name: creditName });
    for (let i = 0; i < 10 && document.activeElement !== link; i++) {
      userEvent.tab();
    }
    expect(link).toHaveFocus();
  });
});
