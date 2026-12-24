'use client';

import { useEffect, useId, useState } from 'react';

export type FaqItem = { question: string; answer: string; id?: string };

function slugifyQuestion(question: string): string {
  return question
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

/** Accordion following the WAI-ARIA disclosure pattern: each question is a
 * button inside a heading, and it controls the answer region below it.
 * Several answers can be open at once. */
export function FaqAccordion({
  items,
  expandAllLabel = 'Expand all',
  collapseAllLabel = 'Collapse all',
}: {
  items: FaqItem[];
  expandAllLabel?: string;
  collapseAllLabel?: string;
}) {
  const baseId = useId();
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());

  const anchorIds = items.map((item, index) => item.id ?? (slugifyQuestion(item.question) || `faq-${index}`));

  useEffect(() => {
    function openFromHash() {
      const hash = window.location.hash.replace(/^#/, '');
      if (!hash) return;
      const targetIndex = anchorIds.indexOf(hash);
      if (targetIndex === -1) return;
      setOpen((current) => {
        if (current.has(targetIndex)) return current;
        const next = new Set(current);
        next.add(targetIndex);
        return next;
      });
    }

    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, [anchorIds.join('|')]);

  function toggle(index: number) {
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  const allOpen = items.length > 0 && open.size === items.length;

  function toggleAll() {
    setOpen(allOpen ? new Set() : new Set(items.map((_, index) => index)));
  }

  return (
    <>
    <button
      type="button"
      onClick={toggleAll}
      className="mb-4 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-gray-700 dark:hover:bg-gray-800 dark:focus-visible:ring-teal-400"
    >
      {allOpen ? collapseAllLabel : expandAllLabel}
    </button>
    <div className="divide-y divide-gray-200 border-y border-gray-200 dark:divide-gray-800 dark:border-gray-800">
      {items.map((item, index) => {
        const anchorId = anchorIds[index];
        const buttonId = `${baseId}-q${index}`;
        const panelId = `${baseId}-a${index}`;
        const isOpen = open.has(index);

        return (
          <div key={item.question} id={anchorId}>
            <h2>
              <button
                type="button"
                id={buttonId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(index)}
                className="flex w-full items-center justify-between gap-4 py-4 text-left text-base font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:focus-visible:ring-teal-400"
              >
                <span>{item.question}</span>
                <span aria-hidden="true" className="text-xl leading-none">
                  {isOpen ? '−' : '+'}
                </span>
              </button>
            </h2>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className="pb-4 text-gray-600 dark:text-gray-400"
            >
              {item.answer}
            </div>
          </div>
        );
      })}
    </div>
    </>
  );
}
