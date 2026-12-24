import type { Stream, Withdrawal } from './api';
import { formatAmount, formatRemainingDuration, formatTokenAmount, tokenLabel } from './format';

const UTF8_BOM = '\uFEFF';

const CSV_HEADERS = [
  'Stream ID',
  'NGO',
  'Token',
  'Status',
  'Committed',
  'Withdrawn',
  'Rate per second',
  'Remaining',
  'Created',
];

function escapeCsvField(value: string): string {
  // A field starting with =, +, - or @ runs as a formula when opened in a
  // spreadsheet — prefix it with a single quote so it's read as literal
  // text instead (the standard CSV injection mitigation).
  const guarded = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

/** Serializes a header row and data rows with the same field escaping and
 * UTF-8 BOM as the other CSV exports. */
function serializeCsv(headers: string[], rows: string[][]): string {
  return (
    UTF8_BOM +
    [headers, ...rows.map((row) => row.map(escapeCsvField))].map((row) => row.join(',')).join('\n')
  );
}

/** Builds a CSV of a donor's streams for the dashboard's "Export CSV"
 * button — one row per stream, amounts run through formatTokenAmount. Prefixed with
 * a UTF-8 BOM so spreadsheet applications correctly decode non-ASCII characters. */
export function buildDonationHistoryCsv(streams: Stream[]): string {
  const rows = streams.map((stream) => {
    const committed = BigInt(stream.balance) + BigInt(stream.withdrawn);
    return [
      stream.onChainId,
      stream.ngo.name,
      tokenLabel(stream.tokenAddress),
      stream.status === 'ACTIVE' ? 'Active' : stream.status === 'PAUSED' ? 'Paused' : 'Cancelled',
      formatTokenAmount(committed.toString(), stream.tokenAddress),
      formatTokenAmount(stream.withdrawn, stream.tokenAddress),
      formatTokenAmount(stream.rate, stream.tokenAddress),
      formatRemainingDuration(stream.balance, stream.rate),
      new Date(stream.createdAt).toLocaleDateString('en-US', { timeZone: 'UTC' }),
    ].map(escapeCsvField);
  });

  return UTF8_BOM + [CSV_HEADERS, ...rows].map((row) => row.join(',')).join('\n');
}

const WITHDRAWAL_CSV_HEADERS = ['Date', 'Stream ID', 'Amount'];

/** Builds a CSV of an NGO's withdrawal history for the NGO admin page's
 * "Export CSV" button — one row per withdrawal, header row only when the
 * history is empty. Uses the same field escaping and UTF-8 BOM as the
 * donation export. */
export function buildWithdrawalHistoryCsv(withdrawals: Withdrawal[]): string {
  const rows = withdrawals.map((withdrawal) =>
    [
      new Date(withdrawal.createdAt).toISOString(),
      withdrawal.streamId,
      formatAmount(withdrawal.amount),
    ].map(escapeCsvField),
  );

  return UTF8_BOM + [WITHDRAWAL_CSV_HEADERS, ...rows].map((row) => row.join(',')).join('\n');
}
export function buildNgoStreamsCsv(streams: Stream[]): string {
  const headers = ['id', 'onChainId', 'donor', 'token', 'rate', 'balance', 'withdrawn', 'status', 'createdAt'];
  const rows = streams.map((s) => [
    s.id,
    s.onChainId,
    s.donor.address,
    s.tokenAddress,
    s.rate,
    s.balance,
    s.withdrawn,
    s.status,
    s.createdAt,
  ]);
  return serializeCsv(headers, rows);
}
