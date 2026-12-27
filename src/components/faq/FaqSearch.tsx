'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';

import { FaqAccordion, type FaqItem } from './FaqAccordion';

export function FaqSearch({ items }: { items: FaqItem[] }) {
  const t = useTranslations('Faq');
  const [query, setQuery] = useState('');
  const normalizedQuery = query.trim().toLocaleLowerCase();

  const filteredItems = useMemo(() => {
    if (!normalizedQuery) return items;
    return items.filter((item) => {
      const haystack = `${item.question} ${item.answer}`.toLocaleLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [items, normalizedQuery]);

  return (
    <div>
      <div className="flex items-end gap-3">
        <label className="block flex-1">
          <span className="sr-only">{t('searchLabel')}</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
          />
        </label>
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-gray-700 dark:hover:bg-gray-800 dark:focus-visible:ring-teal-400"
          >
            {t('clearSearch')}
          </button>
        )}
      </div>

      <p aria-live="polite" className="mt-3 text-sm text-gray-600 dark:text-gray-400">
        {t('resultCount', { count: filteredItems.length })}
      </p>

      {filteredItems.length === 0 ? (
        <p className="mt-6 text-gray-600 dark:text-gray-400">
          {t('noResults', { query: query.trim() })}
        </p>
      ) : (
        <div className="mt-6">
          <FaqAccordion
            key={normalizedQuery}
            items={filteredItems}
            expandAllLabel={t('expandAll')}
            collapseAllLabel={t('collapseAll')}
          />
        </div>
      )}
    </div>
  );
}
