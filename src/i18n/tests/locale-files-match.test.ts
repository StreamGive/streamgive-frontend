import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { LOCALE_LABELS, LOCALES } from '../config';

describe('locale configuration', () => {
  it('every message file has a matching LOCALES entry', () => {
    const messagesDirectory = join(process.cwd(), 'messages');
    const files = readdirSync(messagesDirectory)
      .filter((file) => file.endsWith('.json'))
      .map((file) => file.replace(/\.json$/, ''));

    for (const locale of files) {
      expect(LOCALES, `${locale}.json exists but ${locale} is missing from LOCALES`).toContain(locale);
    }
  });

  it('every LOCALES entry has a matching message file', () => {
    const messagesDirectory = join(process.cwd(), 'messages');
    const files = readdirSync(messagesDirectory)
      .filter((file) => file.endsWith('.json'))
      .map((file) => file.replace(/\.json$/, ''));

    for (const locale of LOCALES) {
      expect(files, `${locale} is in LOCALES but ${locale}.json is missing`).toContain(locale);
    }
  });

  it('every LOCALES entry has a LOCALE_LABELS entry', () => {
    for (const locale of LOCALES) {
      expect(LOCALE_LABELS, `${locale} is in LOCALES but missing from LOCALE_LABELS`).toHaveProperty(locale);
    }
  });
});
