import { ReactElement } from 'react';
import { waitFor } from '@testing-library/dom';
import { renderHook } from '@testing-library/react-hooks';
import { NsoMpdQuestionnaireTestWrapper } from '../NsoMpdQuestionnaireTestWrapper';
import { MinistriesQuery } from './Ministries.generated';
import { flattenMinistries, useOneAppMinistries } from './useOneAppMinistries';

const t = (key: string) => key;

const ministries: MinistriesQuery['ministries'] = [
  {
    id: 'campus',
    name: 'Campus Ministry',
    children: [
      { id: 'univ', name: 'University' },
      { id: 'hs', name: 'High School' },
    ],
  },
  {
    id: 'other',
    name: 'Other Ministries',
    children: [
      { id: 'film', name: 'Jesus Film Project' },
      { id: 'other', name: 'Other' },
    ],
  },
  { id: 'aia', name: 'Athletes in Action', children: [] },
  {
    id: 'city',
    name: 'City',
    children: [{ id: 'nyc', name: 'New York City' }],
  },
];

describe('flattenMinistries', () => {
  it('expands allowlisted roots and sorts alphabetically with "Other" pinned last', () => {
    expect(flattenMinistries(ministries, t)).toEqual([
      { id: 'aia', name: 'Athletes in Action', label: 'Athletes in Action' },
      { id: 'city', name: 'City', label: 'City' },
      { id: 'hs', name: 'High School', label: 'High School' },
      { id: 'film', name: 'Jesus Film Project', label: 'Jesus Film Project' },
      { id: 'univ', name: 'University', label: 'University' },
      { id: 'other', name: 'Other', label: 'Other' },
    ]);
  });

  it('keeps non-allowlisted roots as single options even when they have children', () => {
    const result = flattenMinistries(ministries, t);
    expect(result).toContainEqual({ id: 'city', name: 'City', label: 'City' });
    expect(result).not.toContainEqual({
      id: 'nyc',
      name: 'New York City',
      label: 'New York City',
    });
  });

  it("labels only Campus Ministry's Field and Office sub-ministries, keeping the saved name", () => {
    const withFieldAndOffice: MinistriesQuery['ministries'] = [
      {
        id: 'campus',
        name: 'Campus Ministry',
        children: [
          { id: 'field', name: 'Field' },
          { id: 'office', name: 'Office' },
        ],
      },
      {
        id: 'other',
        name: 'Other Ministries',
        children: [{ id: 'other-office', name: 'Office' }],
      },
    ];
    expect(flattenMinistries(withFieldAndOffice, t)).toEqual([
      { id: 'field', name: 'Field', label: 'Field (Campus Ministry)' },
      { id: 'other-office', name: 'Office', label: 'Office' },
      { id: 'office', name: 'Office', label: 'Office (Capacity)' },
    ]);
  });

  it('drops ministries without a name', () => {
    const withNulls: MinistriesQuery['ministries'] = [
      { id: 'nameless-root', name: null, children: [] },
      {
        id: 'campus',
        name: 'Campus Ministry',
        children: [
          { id: 'univ', name: 'University' },
          { id: 'nameless-child', name: null },
        ],
      },
    ];
    expect(flattenMinistries(withNulls, t)).toEqual([
      { id: 'univ', name: 'University', label: 'University' },
    ]);
  });
});

describe('useOneAppMinistries', () => {
  const wrapper = ({ children }: { children: ReactElement }) => (
    <NsoMpdQuestionnaireTestWrapper>{children}</NsoMpdQuestionnaireTestWrapper>
  );

  it('returns an empty list while loading', () => {
    const { result } = renderHook(() => useOneAppMinistries(), { wrapper });

    expect(result.current).toEqual({ ministries: [], loading: true });
  });

  it('flattens and sorts the ministries once the query resolves', async () => {
    const { result } = renderHook(() => useOneAppMinistries(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.ministries.map((ministry) => ministry.name)).toEqual([
      'Athletes in Action',
      'High School',
      'Jesus Film Project',
      'University',
    ]);
  });
});
