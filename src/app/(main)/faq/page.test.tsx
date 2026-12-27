import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import en from '../../../../messages/en.json';
import es from '../../../../messages/es.json';

let messages: typeof en.Faq = en.Faq;

vi.mock('next-intl/server', () => ({
  getTranslations: async () => {
    const t = (key: string, values?: { count?: number; query?: string }) => {
      const value = (messages as Record<string, unknown>)[key];
      if (typeof value !== 'string') return String(value ?? key);
      if (values?.count !== undefined) {
        return value
          .replace('{count, plural, one {# question} other {# questions}}', values.count === 1 ? '1 question' : `${values.count} questions`)
          .replace('{count, plural, one {# pregunta} other {# preguntas}}', values.count === 1 ? '1 pregunta' : `${values.count} preguntas`)
          .replace('{count, plural, one {# question} other {# questions}}', values.count === 1 ? '1 question' : `${values.count} questions`);
      }
      if (values?.query !== undefined) return value.replace('{query}', values.query);
      return value;
    };
    t.raw = (key: 'items') => messages[key];
    return t;
  },
}));

vi.mock('next-intl', () => ({
  useTranslations: () => {
    const t = (key: string, values?: { count?: number; query?: string }) => {
      const value = (messages as Record<string, unknown>)[key];
      if (typeof value !== 'string') return String(value ?? key);
      if (values?.count !== undefined) {
        if (value.includes('plural')) {
          const isOne = values.count === 1;
          if (value.includes('pregunta')) return isOne ? '1 pregunta' : `${values.count} preguntas`;
          return isOne ? '1 question' : `${values.count} questions`;
        }
        return value.replace('{count}', String(values.count));
      }
      if (values?.query !== undefined) return value.replace('{query}', values.query);
      return value;
    };
    t.raw = (key: 'items') => messages[key];
    return t;
  },
}));

import FaqPage, { generateMetadata } from './page';

describe('FaqPage', () => {
  it('renders the heading and one accordion button per question', async () => {
    messages = en.Faq;
    render(await FaqPage());

    expect(
      screen.getByRole('heading', { level: 1, name: 'Frequently asked questions' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search questions' })).toBeInTheDocument();
    for (const item of en.Faq.items) {
      expect(screen.getByRole('button', { name: item.question })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
    }
  });

  it('covers fees, cancelling, refunds and wallets', () => {
    const questions = en.Faq.items.map((item) => item.question).join(' ');

    expect(questions).toMatch(/cost/i);
    expect(questions).toMatch(/cancel/i);
    expect(questions).toMatch(/refund/i);
    expect(questions).toMatch(/wallet/i);
  });

  it('renders the Spanish copy when that locale is selected', async () => {
    messages = es.Faq as typeof en.Faq;
    render(await FaqPage());

    expect(
      screen.getByRole('heading', { level: 1, name: 'Preguntas frecuentes' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Buscar preguntas' })).toBeInTheDocument();
  });

  it('filters questions by text and announces the visible count', async () => {
    messages = en.Faq;
    const user = userEvent.setup();
    render(await FaqPage());

    const search = screen.getByRole('searchbox', { name: 'Search questions' });
    await user.type(search, 'refund');

    expect(screen.getByRole('button', { name: 'Can I get a refund?' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'What is a stream?' })).not.toBeInTheDocument();
    expect(screen.getByText('1 question')).toHaveAttribute('aria-live', 'polite');
  });

  it('shows an empty state and clears the search', async () => {
    messages = en.Faq;
    const user = userEvent.setup();
    render(await FaqPage());

    const search = screen.getByRole('searchbox', { name: 'Search questions' });
    await user.type(search, 'zzzzzz');
    expect(screen.getByText('No questions match "zzzzzz".')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(search).toHaveValue('');
    expect(screen.getByRole('button', { name: 'What is a stream?' })).toBeInTheDocument();
  });

  it('sets the page title and description from the translations', async () => {
    messages = en.Faq;

    await expect(generateMetadata()).resolves.toEqual({
      title: 'Frequently asked questions',
      description: en.Faq.description,
    });
  });

  it('keeps the English and Spanish FAQ the same length', () => {
    expect(es.Faq.items).toHaveLength(en.Faq.items.length);
  });
});
