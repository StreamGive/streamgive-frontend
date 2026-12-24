import { getTranslations } from 'next-intl/server';

const FIELD_COUNT = 5;

export default async function ApplyLoading() {
  const t = await getTranslations('Apply');

  return (
    <main id="main" className="px-6 py-16 sm:px-12" aria-busy="true">
      <div role="status">
        <span className="sr-only">Loading…</span>
        <h1 className="text-2xl font-bold">{t('heading')}</h1>
      </div>

      <div className="mt-2 max-w-md space-y-2" aria-hidden="true">
        <div className="h-4 w-full animate-pulse rounded bg-gray-200 motion-reduce:animate-none dark:bg-gray-800" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-gray-200 motion-reduce:animate-none dark:bg-gray-800" />
      </div>

      <div className="mt-8 max-w-md space-y-6" aria-hidden="true">
        {Array.from({ length: FIELD_COUNT }, (_, i) => (
          <div key={i} className="animate-pulse motion-reduce:animate-none">
            <div className="h-4 w-28 rounded bg-gray-200 dark:bg-gray-800" />
            {i === 1 ? (
              <div className="mt-2 h-24 rounded-md bg-gray-100 dark:bg-gray-900" />
            ) : (
              <div className="mt-2 h-10 rounded-md bg-gray-100 dark:bg-gray-900" />
            )}
          </div>
        ))}
        <div className="h-11 w-full animate-pulse rounded-md bg-gray-200 motion-reduce:animate-none dark:bg-gray-800" />
      </div>
    </main>
  );
}
