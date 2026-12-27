import { screen, fireEvent, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { NgoExplorer } from './NgoExplorer';
import type { NgoProfile } from '@/lib/api';
import { renderWithIntl } from '@/test/renderWithIntl';

const mockReplace = vi.fn();
const mockPrefetch = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, prefetch: mockPrefetch }),
  usePathname: () => '/ngos',
  useSearchParams: () => mockSearchParams,
}));

function setConnection(
  connection: { saveData?: boolean; effectiveType?: string } | undefined,
): void {
  if (connection === undefined) {
    Reflect.deleteProperty(navigator, 'connection');
  } else {
    Object.defineProperty(navigator, 'connection', {
      configurable: true,
      value: connection,
    });
  }
}

function makeNgo(overrides: Partial<NgoProfile>): NgoProfile {
  return {
    id: overrides.id ?? 'ngo-1',
    ownerAddress: 'GABC',
    name: overrides.name ?? 'NGO',
    verified: false,
    createdAt: overrides.createdAt ?? '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    stats: {
      totalCommitted: '0',
      totalWithdrawn: '0',
      activeStreamCount: 0,
      donorCount: 0,
      ...overrides.stats,
    },
    ...overrides,
  };
}

// 20 NGOs: 15 match "Water", 5 don't. PAGE_SIZE is 9, so more than one page
// of "Water" matches exist once loaded.
function buildNgos(): NgoProfile[] {
  const ngos: NgoProfile[] = [];
  for (let i = 0; i < 15; i++) {
    ngos.push(
      makeNgo({
        id: `water-${i}`,
        name: `Clean Water Org ${i}`,
        createdAt: new Date(2026, 0, i + 1).toISOString(),
      }),
    );
  }
  for (let i = 0; i < 5; i++) {
    ngos.push(
      makeNgo({
        id: `other-${i}`,
        name: `Education Fund ${i}`,
        createdAt: new Date(2026, 0, 100 + i).toISOString(),
      }),
    );
  }
  return ngos;
}

describe('NgoExplorer', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockPrefetch.mockClear();
    mockSearchParams = new URLSearchParams();
  });

  afterEach(() => {
    setConnection(undefined);
  });

  it.each([
    { locale: 'en' as const, options: ['Newest', 'Most active streams', 'Most committed'], empty: 'No verified NGOs yet.', noMatch: 'No NGOs match "Missing".' },
    { locale: 'es' as const, options: ['Más recientes', 'Más flujos activos', 'Mayor importe comprometido'], empty: 'Aún no hay ONG verificadas.', noMatch: 'Ninguna ONG coincide con "Missing".' },
  ])('shows sort labels and empty states in $locale', ({ locale, options, empty, noMatch }) => {
    const { rerender } = renderWithIntl(<NgoExplorer ngos={[]} />, locale);
    expect(screen.getByText(empty)).toBeInTheDocument();

    rerender(<NgoExplorer ngos={buildNgos()} />);
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(options);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Missing' } });
    expect(screen.getByText(noMatch)).toBeInTheDocument();
  });

  it('moves focus to the results list when the skip link is activated', () => {
    const { container } = renderWithIntl(<NgoExplorer ngos={buildNgos()} />);
    const skipLink = screen.getByRole('link', { name: 'Skip to results' });
    expect(skipLink).toHaveAttribute('href', '#ngo-results');

    fireEvent.click(skipLink);

    expect(container.querySelector('#ngo-results')).toHaveFocus();
  });

  it('keeps search results consistent with Load more across more than one page', () => {
    const ngos = buildNgos();
    renderWithIntl(<NgoExplorer ngos={ngos} />);

    // First page: PAGE_SIZE (9) of the 20 total NGOs shown, unfiltered.
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(9);

    fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
    // Second page: 2 * PAGE_SIZE (18) of the 20 total NGOs shown.
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(18);

    // Now search: only the 15 "Water" NGOs should be considered, not just
    // the ones already loaded onto the page.
    const searchInput = screen.getByPlaceholderText('Search NGOs by name… (press /)');
    fireEvent.change(searchInput, { target: { value: 'Water' } });

    // Search resets to page 1, so only PAGE_SIZE of the 15 matches show.
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(9);
    expect(screen.queryByText('Education Fund 0')).not.toBeInTheDocument();

    // Load more again: all 15 matches (not 20) become visible, and no
    // non-matching NGO reappears.
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(15);
    expect(screen.queryByText('Education Fund 0')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
  });

  it('resets pagination to page 1 when the search term changes after loading more', () => {
    const ngos = buildNgos();
    renderWithIntl(<NgoExplorer ngos={ngos} />);

    fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
    expect(mockReplace).toHaveBeenLastCalledWith('/ngos?page=2', { scroll: false });

    fireEvent.change(screen.getByPlaceholderText('Search NGOs by name… (press /)'), {
      target: { value: 'Water' },
    });
    expect(mockReplace).toHaveBeenLastCalledWith('/ngos?q=Water', { scroll: false });
  });

  it('restores search and page state from the URL on mount', () => {
    mockSearchParams = new URLSearchParams('q=Water&page=2');
    const ngos = buildNgos();
    renderWithIntl(<NgoExplorer ngos={ngos} />);

    expect(screen.getByDisplayValue('Water')).toBeInTheDocument();
    // Page 2 of the 15 "Water" matches: min(2 * 9, 15) = 15 visible.
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(15);
  });

  it('restores the sort from the URL on mount', () => {
    mockSearchParams = new URLSearchParams('sort=most-active-streams');
    const ngos = [
      makeNgo({ id: 'a', name: 'Alpha', stats: { totalCommitted: '0', totalWithdrawn: '0', activeStreamCount: 1, donorCount: 0 } }),
      makeNgo({ id: 'b', name: 'Beta', stats: { totalCommitted: '0', totalWithdrawn: '0', activeStreamCount: 5, donorCount: 0 } }),
      makeNgo({ id: 'c', name: 'Gamma', stats: { totalCommitted: '0', totalWithdrawn: '0', activeStreamCount: 3, donorCount: 0 } }),
    ];
    renderWithIntl(<NgoExplorer ngos={ngos} />);

    expect(screen.getByRole('combobox')).toHaveValue('most-active-streams');

    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual(['Beta', 'Gamma', 'Alpha']);
  });

  it('writes the sort to the URL when changed (and clears page)', () => {
    mockSearchParams = new URLSearchParams('q=Water&page=2');
    const ngos = buildNgos();
    renderWithIntl(<NgoExplorer ngos={ngos} />);

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'most-committed' } });

    expect(mockReplace).toHaveBeenLastCalledWith(
      '/ngos?q=Water&sort=most-committed',
      { scroll: false },
    );
  });

  it('shows an empty state when the search matches nothing', () => {
    const ngos = buildNgos();
    renderWithIntl(<NgoExplorer ngos={ngos} />);

    fireEvent.change(screen.getByPlaceholderText('Search NGOs by name… (press /)'), {
      target: { value: 'Nonexistent Org' },
    });

    expect(screen.getByText('No NGOs match "Nonexistent Org".')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
  });

  it('clears the query and focuses the search box without resetting the sort', () => {
    mockSearchParams = new URLSearchParams('sort=most-committed');
    const ngos = buildNgos();
    renderWithIntl(<NgoExplorer ngos={ngos} />);

    const searchInput = screen.getByRole('searchbox');
    fireEvent.change(searchInput, { target: { value: 'Nonexistent Org' } });
    expect(screen.getByText('No NGOs match "Nonexistent Org".')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));

    expect(searchInput).toHaveValue('');
    expect(searchInput).toHaveFocus();
    expect(screen.getByRole('combobox')).toHaveValue('most-committed');
    expect(mockReplace).toHaveBeenLastCalledWith('/ngos?sort=most-committed', { scroll: false });
  });

  it('renders a single card per NGO: one heading, one badge, one stats block and one link', () => {
    const ngos = [
      makeNgo({ id: 'a', name: 'Alpha', verified: true }),
      makeNgo({ id: 'b', name: 'Beta', verified: true }),
    ];
    renderWithIntl(<NgoExplorer ngos={ngos} />);

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);

    for (const item of items) {
      const card = within(item);
      expect(card.getAllByRole('heading')).toHaveLength(1);
      expect(card.getAllByText('Verified')).toHaveLength(1);
      expect(card.getAllByText('Committed')).toHaveLength(1);
      expect(card.getAllByRole('link')).toHaveLength(1);
    }
  });

  it('sorts "Most committed" by comparing raw totals as BigInt, not parseFloat', () => {
    // 2^53 and 2^53 + 1 round to the identical double under parseFloat —
    // a parseFloat-based sort sees a tie and (being a stable sort) leaves
    // them in input order, same as if it had sorted them wrong. Only a
    // BigInt comparison tells them apart.
    const smaller = makeNgo({
      id: 'smaller',
      name: 'Smaller Totals Org',
      stats: {
        totalCommitted: '9007199254740992', // 2^53
        totalWithdrawn: '0',
        activeStreamCount: 0,
        donorCount: 0,
      },
    });
    const larger = makeNgo({
      id: 'larger',
      name: 'Larger Totals Org',
      stats: {
        totalCommitted: '9007199254740993', // 2^53 + 1
        totalWithdrawn: '0',
        activeStreamCount: 0,
        donorCount: 0,
      },
    });
    // Input order puts the smaller total first, so a no-op "sort" would
    // leave it first too — the opposite of what "Most committed" promises.
    renderWithIntl(<NgoExplorer ngos={[smaller, larger]} />);

    fireEvent.change(screen.getByLabelText('Sort NGOs'), {
      target: { value: 'most-committed' },
    });

    const names = screen.getAllByRole('heading', { level: 2 }).map((el) => el.textContent);
    expect(names).toEqual(['Larger Totals Org', 'Smaller Totals Org']);
  });
  it('ignores stale out-of-order search responses when typing quickly', async () => {
    const ngos = buildNgos();
    renderWithIntl(<NgoExplorer ngos={ngos} />);

    const searchInput = screen.getByPlaceholderText('Search NGOs by name… (press /)');

    // Simulate typing "Water" first (slow response) then quickly "Education" (fast response)
    fireEvent.change(searchInput, { target: { value: 'Water' } });
    fireEvent.change(searchInput, { target: { value: 'Education' } });

    // The current search value is Education, showing the 5 Education matches
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(5);
    expect(screen.getByText('Education Fund 0')).toBeInTheDocument();
    expect(screen.queryByText('Clean Water Org 0')).not.toBeInTheDocument();
  });

  it('prefetches a profile route and data once per card on hover and focus', () => {
    const ngos = [makeNgo({ id: 'a', name: 'Alpha' }), makeNgo({ id: 'b', name: 'Beta' })];
    renderWithIntl(<NgoExplorer ngos={ngos} />);
    const alpha = screen.getByRole('link', { name: /Alpha/ });
    const beta = screen.getByRole('link', { name: /Beta/ });

    fireEvent.mouseEnter(alpha);
    expect(mockPrefetch).toHaveBeenCalledTimes(1);
    expect(mockPrefetch).toHaveBeenCalledWith('/ngos/a', { kind: 'full' });

    // Repeat hover and focus on the same card do not prefetch again.
    fireEvent.mouseEnter(alpha);
    fireEvent.focus(alpha);
    expect(mockPrefetch).toHaveBeenCalledTimes(1);

    fireEvent.focus(beta);
    expect(mockPrefetch).toHaveBeenCalledTimes(2);
    expect(mockPrefetch).toHaveBeenLastCalledWith('/ngos/b', { kind: 'full' });

    fireEvent.focus(beta);
    fireEvent.mouseEnter(beta);
    expect(mockPrefetch).toHaveBeenCalledTimes(2);
  });

  it.each([
    { saveData: true, effectiveType: '4g' },
    { saveData: false, effectiveType: 'slow-2g' },
    { saveData: false, effectiveType: '2g' },
  ])('skips prefetching on slow or data saver connections: %o', (connection) => {
    setConnection(connection);
    renderWithIntl(<NgoExplorer ngos={[makeNgo({ id: 'a', name: 'Alpha' })]} />);
    const card = screen.getByRole('link', { name: /Alpha/ });

    fireEvent.mouseEnter(card);
    fireEvent.focus(card);

    expect(mockPrefetch).not.toHaveBeenCalled();
  });

  it('prefetches on a fast connection with saveData off', () => {
    setConnection({ saveData: false, effectiveType: '4g' });
    renderWithIntl(<NgoExplorer ngos={[makeNgo({ id: 'a', name: 'Alpha' })]} />);

    fireEvent.focus(screen.getByRole('link', { name: /Alpha/ }));

    expect(mockPrefetch).toHaveBeenCalledWith('/ngos/a', { kind: 'full' });
  });
});
