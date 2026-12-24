import { describe, expect, it } from 'vitest';

import type { Stream } from '@/lib/api';

import { filterStreams, initialStreamFilter, sortStreams, type SortOrder } from './streamFilters';

function makeStream(overrides: Partial<Stream> = {}): Stream {
  return {
    id: 'stream-1',
    onChainId: '1',
    tokenAddress: 'CTOKEN',
    rate: '10',
    balance: '1000',
    withdrawn: '0',
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    donor: { address: 'G123' },
    ngo: { id: 'ngo-1', name: 'Test NGO', ownerAddress: 'GNGO' },
    ...overrides,
  };
}

describe('initialStreamFilter', () => {
  it('returns ALL when there are no streams', () => {
    expect(initialStreamFilter([])).toBe('ALL');
  });

  it('returns ALL when there are only ended streams', () => {
    const streams = [
      makeStream({ id: 'a', status: 'CANCELLED', balance: '0' }),
      makeStream({ id: 'b', status: 'CANCELLED', balance: '0' }),
    ];

    expect(initialStreamFilter(streams)).toBe('ALL');
  });

  it('returns ACTIVE when there is a mix of ended and active streams', () => {
    const streams = [
      makeStream({ id: 'a', status: 'CANCELLED', balance: '0' }),
      makeStream({ id: 'b', status: 'ACTIVE', balance: '500' }),
    ];

    expect(initialStreamFilter(streams)).toBe('ACTIVE');
  });
});

describe('filterStreams', () => {
  it('keeps only streams for the given token', () => {
    const streams = [
      makeStream({ id: 'a', tokenAddress: 'CNATIVE' }),
      makeStream({ id: 'b', tokenAddress: 'CUSDC' }),
      makeStream({ id: 'c', tokenAddress: 'CNATIVE' }),
    ];

    expect(filterStreams(streams, 'ALL', '', 'CNATIVE').map((s) => s.id)).toEqual(['a', 'c']);
  });

  it('treats an empty token as all tokens', () => {
    const streams = [
      makeStream({ id: 'a', tokenAddress: 'CNATIVE' }),
      makeStream({ id: 'b', tokenAddress: 'CUSDC' }),
    ];

    expect(filterStreams(streams, 'ALL', '', '')).toHaveLength(2);
  });

  it('combines the token filter with the status filter', () => {
    const streams = [
      makeStream({ id: 'a', tokenAddress: 'CNATIVE', status: 'ACTIVE' }),
      makeStream({ id: 'b', tokenAddress: 'CNATIVE', status: 'CANCELLED' }),
      makeStream({ id: 'c', tokenAddress: 'CUSDC', status: 'ACTIVE' }),
    ];

    expect(filterStreams(streams, 'ACTIVE', '', 'CNATIVE').map((s) => s.id)).toEqual(['a']);
  });
});

describe('sortStreams', () => {
  it('sorts newest by descending createdAt', () => {
    const streams = [
      makeStream({ id: 'old', createdAt: '2026-01-01T00:00:00.000Z' }),
      makeStream({ id: 'new', createdAt: '2026-03-01T00:00:00.000Z' }),
      makeStream({ id: 'mid', createdAt: '2026-02-01T00:00:00.000Z' }),
    ];

    expect(sortStreams(streams, 'newest').map((s) => s.id)).toEqual(['new', 'mid', 'old']);
  });

  it('sorts oldest by ascending createdAt', () => {
    const streams = [
      makeStream({ id: 'new', createdAt: '2026-03-01T00:00:00.000Z' }),
      makeStream({ id: 'old', createdAt: '2026-01-01T00:00:00.000Z' }),
      makeStream({ id: 'mid', createdAt: '2026-02-01T00:00:00.000Z' }),
    ];

    expect(sortStreams(streams, 'oldest').map((s) => s.id)).toEqual(['old', 'mid', 'new']);
  });

  it('sorts largest-committed by descending balance + withdrawn', () => {
    const streams = [
      makeStream({ id: 'small', balance: '100', withdrawn: '50' }),
      makeStream({ id: 'large', balance: '9000', withdrawn: '1000' }),
      makeStream({ id: 'mid', balance: '400', withdrawn: '300' }),
    ];

    expect(sortStreams(streams, 'largest-committed').map((s) => s.id)).toEqual([
      'large',
      'mid',
      'small',
    ]);
  });

  it('compares committed amounts beyond Number.MAX_SAFE_INTEGER precisely', () => {
    const streams = [
      makeStream({ id: 'lower', balance: '9007199254740992', withdrawn: '0' }),
      makeStream({ id: 'higher', balance: '9007199254740993', withdrawn: '0' }),
    ];

    expect(sortStreams(streams, 'largest-committed').map((s) => s.id)).toEqual(['higher', 'lower']);
  });

  it('sorts ending-soonest by ascending remaining balance / rate', () => {
    const streams = [
      makeStream({ id: 'long', balance: '1000', rate: '10' }),
      makeStream({ id: 'short', balance: '100', rate: '10' }),
      makeStream({ id: 'mid', balance: '500', rate: '10' }),
    ];

    expect(sortStreams(streams, 'ending-soonest').map((s) => s.id)).toEqual([
      'short',
      'mid',
      'long',
    ]);
  });

  it('puts depleted, inactive and zero-rate streams in their ending-soonest positions', () => {
    const streams = [
      makeStream({ id: 'paused', status: 'PAUSED', balance: '1', rate: '100' }),
      makeStream({ id: 'cancelled', status: 'CANCELLED', balance: '1', rate: '100' }),
      makeStream({ id: 'zero-rate', rate: '0' }),
      makeStream({ id: 'depleted', balance: '0', rate: '10' }),
      makeStream({ id: 'active', balance: '100', rate: '10' }),
    ];

    expect(sortStreams(streams, 'ending-soonest').map((s) => s.id)).toEqual([
      'depleted',
      'active',
      'paused',
      'cancelled',
      'zero-rate',
    ]);
  });

  it('preserves input order when createdAt values are equal', () => {
    const streams = [
      makeStream({ id: 'a', createdAt: '2026-01-01T00:00:00.000Z' }),
      makeStream({ id: 'b', createdAt: '2026-01-01T00:00:00.000Z' }),
    ];

    expect(sortStreams(streams, 'newest').map((s) => s.id)).toEqual(['a', 'b']);
    expect(sortStreams(streams, 'oldest').map((s) => s.id)).toEqual(['a', 'b']);
  });

  it('preserves input order when committed amounts are equal', () => {
    const streams = [
      makeStream({ id: 'a', balance: '100', withdrawn: '50' }),
      makeStream({ id: 'b', balance: '50', withdrawn: '100' }),
    ];

    expect(sortStreams(streams, 'largest-committed').map((s) => s.id)).toEqual(['a', 'b']);
  });

  it('preserves input order when remaining time is equal', () => {
    const streams = [
      makeStream({ id: 'a', balance: '100', rate: '10' }),
      makeStream({ id: 'b', balance: '200', rate: '20' }),
    ];

    expect(sortStreams(streams, 'ending-soonest').map((s) => s.id)).toEqual(['a', 'b']);
  });

  it.each<SortOrder>(['newest', 'oldest', 'largest-committed', 'ending-soonest'])(
    'returns an empty list unchanged for %s',
    (order) => {
      expect(sortStreams([], order)).toEqual([]);
    },
  );

  it('does not mutate the input array', () => {
    const streams = [
      makeStream({ id: 'old', createdAt: '2026-01-01T00:00:00.000Z' }),
      makeStream({ id: 'new', createdAt: '2026-03-01T00:00:00.000Z' }),
    ];

    const sorted = sortStreams(streams, 'newest');

    expect(sorted).not.toBe(streams);
    expect(sorted.map((s) => s.id)).toEqual(['new', 'old']);
    expect(streams.map((s) => s.id)).toEqual(['old', 'new']);
  });
});
