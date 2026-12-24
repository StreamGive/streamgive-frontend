'use client';

import { useTranslations } from 'next-intl';
import { useId, useState, useSyncExternalStore } from 'react';

import { APP_URL } from '@/lib/config';
import { useCopyToClipboard } from '@/lib/useCopyToClipboard';

// The origin never changes while the page is open, so there is nothing to
// subscribe to — this just lets React read a different value on the server
// (where `window` does not exist) than in the browser, without a hydration
// mismatch or a setState-in-effect.
const noopSubscribe = () => () => {};

const SIZE_PRESETS = {
  compact: { width: 300, height: 500 },
  standard: { width: 400, height: 600 },
  wide: { width: 600, height: 400 },
  custom: { width: 400, height: 600 },
} as const;

type PresetKey = keyof typeof SIZE_PRESETS;

/**
 * Builds the iframe snippet an NGO pastes into their own site.
 *
 * The origin comes from the browser rather than configuration: it is always
 * right, on production, preview deployments and localhost alike, and there
 * is no environment variable to forget or set wrongly. `APP_URL` is only the
 * server-render fallback, replaced the moment the page hydrates.
 */
export function EmbedSnippet({ ngoId }: { ngoId: string }) {
  const t = useTranslations('EmbedSnippet');
  const headingId = useId();
  const origin = useSyncExternalStore(
    noopSubscribe,
    () => window.location.origin,
    () => APP_URL,
  );

  const [preset, setPreset] = useState<PresetKey>('standard');
  const [customWidth, setCustomWidth] = useState<number>(SIZE_PRESETS.custom.width);
  const [customHeight, setCustomHeight] = useState<number>(SIZE_PRESETS.custom.height);

  const { width, height } =
    preset === 'custom' ? { width: customWidth, height: customHeight } : SIZE_PRESETS[preset];

  const snippet = `<iframe src="${origin}/embed/${ngoId}" width="${width}" height="${height}" style="border:0"></iframe>`;

  const { status, copy } = useCopyToClipboard();

  return (
    <div className="mt-8 rounded-lg border border-gray-200 p-6 dark:border-gray-800">
      <h2 id={headingId} className="font-semibold">
        {t('title')}
      </h2>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
        {t.rich('intro', {
          code: (chunks) => (
            <code className="rounded bg-gray-100 px-1 dark:bg-gray-800">{chunks}</code>
          ),
        })}
      </p>

      <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="flex-1">
          <div className="flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {t('size')}
              </span>
              <select
                aria-label={t('size')}
                value={preset}
                onChange={(event) => setPreset(event.target.value as PresetKey)}
                className="mt-1 block rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
              >
                {Object.keys(SIZE_PRESETS).map((key) => (
                  <option key={key} value={key}>
                    {t(`preset.${key}`)}
                  </option>
                ))}
              </select>
            </label>

            {preset === 'custom' && (
              <>
                <label className="block">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {t('width')}
                  </span>
                  <input
                    type="number"
                    aria-label={t('width')}
                    min={100}
                    value={customWidth}
                    onChange={(event) => setCustomWidth(Number(event.target.value) || 0)}
                    className="mt-1 block w-24 rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {t('height')}
                  </span>
                  <input
                    type="number"
                    aria-label={t('height')}
                    min={100}
                    value={customHeight}
                    onChange={(event) => setCustomHeight(Number(event.target.value) || 0)}
                    className="mt-1 block w-24 rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                  />
                </label>
              </>
            )}
          </div>

          <textarea
            readOnly
            rows={2}
            value={snippet}
            aria-label={t('snippetLabel')}
            aria-describedby={headingId}
            onClick={(event) => event.currentTarget.select()}
            className="mt-3 w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2 font-mono text-xs dark:border-gray-700 dark:bg-gray-800"
          />
          <button
            type="button"
            onClick={() => void copy(snippet)}
            className={`mt-3 rounded-md border px-4 py-2 text-sm font-medium ${
              status === 'error'
                ? 'border-red-300 text-red-700 dark:border-red-800 dark:text-red-400'
                : 'border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800'
            }`}
          >
            {status === 'copied' ? t('copied') : status === 'error' ? t('copyFailed') : t('copy')}
          </button>
          <span role="status" aria-live="polite" className="sr-only">
            {status === 'copied' && t('srCopied')}
            {status === 'error' && t('srError')}
          </span>
        </div>

        <div className="shrink-0">
          <span className="block text-xs font-medium text-gray-500 dark:text-gray-400">
            {t('preview')}
          </span>
          <div className="mt-2 overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
            <iframe
              src={`${origin}/embed/${ngoId}`}
              width={width}
              height={height}
              title={t('previewTitle')}
              style={{ border: 0 }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
