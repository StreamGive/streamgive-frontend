import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CONTRAST_STORAGE_KEY, THEME_STORAGE_KEY } from '@/lib/theme';
import { renderWithIntl } from '@/test/renderWithIntl';

import { ThemeToggle } from './ThemeToggle';

function mockSystemTheme(dark: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockReturnValue({
      matches: dark,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  );
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove('light', 'dark');
  document.documentElement.removeAttribute('data-contrast');
  mockSystemTheme(false);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  document.documentElement.classList.remove('light', 'dark');
  document.documentElement.removeAttribute('data-contrast');
});

describe('ThemeToggle', () => {
  it('cycles through light, dark and system, persisting only explicit preferences', async () => {
    const user = userEvent.setup();
    mockSystemTheme(true);
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    document.documentElement.classList.add('light');
    renderWithIntl(<ThemeToggle />);

    await user.click(screen.getByRole('button', { name: 'Switch to dark mode' }));

    expect(document.documentElement).toHaveClass('dark');
    expect(document.documentElement).not.toHaveClass('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    await user.click(screen.getByRole('button', { name: 'Switch to system mode' }));

    expect(document.documentElement).toHaveClass('dark');
    expect(document.documentElement).not.toHaveClass('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Switch to light mode' }));

    expect(document.documentElement).toHaveClass('light');
    expect(document.documentElement).not.toHaveClass('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(screen.getByRole('button', { name: 'Switch to dark mode' })).toBeInTheDocument();
  });

  it.each([
    ['light', true, 'Switch to dark mode', 'dark'],
    ['dark', false, 'Switch to system mode', 'light'],
  ] as const)(
    'starts with stored %s despite the opposite system theme',
    (stored, dark, label, opposite) => {
      mockSystemTheme(dark);
      localStorage.setItem(THEME_STORAGE_KEY, stored);
      // Simulate the class set before hydration; theme.test.ts covers the script itself.
      document.documentElement.classList.add(stored);

      renderWithIntl(<ThemeToggle />);

      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
      expect(document.documentElement).toHaveClass(stored);
      expect(document.documentElement).not.toHaveClass(opposite);
      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe(stored);
    },
  );

  it('falls back to system when the stored theme is unknown', () => {
    mockSystemTheme(true);
    localStorage.setItem(THEME_STORAGE_KEY, 'sepia');

    renderWithIntl(<ThemeToggle />);

    expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument();
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('sepia');
  });

  it('keeps switching themes when storage reads, writes and removals fail', async () => {
    const user = userEvent.setup();
    for (const method of ['getItem', 'setItem', 'removeItem'] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new Error('Storage unavailable');
      });
    }

    renderWithIntl(<ThemeToggle />);

    await user.click(screen.getByRole('button', { name: 'Switch to light mode' }));
    expect(document.documentElement).toHaveClass('light');
    expect(document.documentElement).not.toHaveClass('dark');

    await user.click(screen.getByRole('button', { name: 'Switch to dark mode' }));
    expect(document.documentElement).toHaveClass('dark');
    expect(document.documentElement).not.toHaveClass('light');

    await user.click(screen.getByRole('button', { name: 'Switch to system mode' }));
    expect(document.documentElement).toHaveClass('light');
    expect(document.documentElement).not.toHaveClass('dark');
    expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument();
  });

  it('cycles contrast through on, off and the system setting without changing the color theme', async () => {
    const user = userEvent.setup();
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    document.documentElement.classList.add('dark');
    renderWithIntl(<ThemeToggle />);

    await user.click(screen.getByRole('button', { name: 'Turn high contrast on' }));
    expect(document.documentElement).toHaveAttribute('data-contrast', 'on');
    expect(localStorage.getItem(CONTRAST_STORAGE_KEY)).toBe('on');

    await user.click(screen.getByRole('button', { name: 'Turn high contrast off' }));
    expect(document.documentElement).toHaveAttribute('data-contrast', 'off');
    expect(localStorage.getItem(CONTRAST_STORAGE_KEY)).toBe('off');

    await user.click(screen.getByRole('button', { name: 'Use system contrast setting' }));
    expect(document.documentElement).not.toHaveAttribute('data-contrast');
    expect(localStorage.getItem(CONTRAST_STORAGE_KEY)).toBeNull();
    expect(screen.getByRole('button', { name: 'Turn high contrast on' })).toBeInTheDocument();
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('resets a saved choice and updates the other contrast control in the header', async () => {
    const user = userEvent.setup();
    localStorage.setItem(CONTRAST_STORAGE_KEY, 'off');
    renderWithIntl(
      <>
        <ThemeToggle />
        <ThemeToggle />
      </>,
    );

    const controls = screen.getAllByRole('button', { name: 'Use system contrast setting' });
    expect(controls).toHaveLength(2);
    expect(document.documentElement).toHaveAttribute('data-contrast', 'off');
    await user.click(controls[0]);

    expect(screen.getAllByRole('button', { name: 'Turn high contrast on' })).toHaveLength(2);
    expect(document.documentElement).not.toHaveAttribute('data-contrast');
    expect(localStorage.getItem(CONTRAST_STORAGE_KEY)).toBeNull();
  });

  it('applies contrast choices and resets from another tab', () => {
    renderWithIntl(<ThemeToggle />);

    function changeInAnotherTab(newValue: string | null) {
      fireEvent(
        window,
        new StorageEvent('storage', {
          key: CONTRAST_STORAGE_KEY,
          newValue,
          storageArea: localStorage,
        }),
      );
    }

    changeInAnotherTab('on');
    expect(document.documentElement).toHaveAttribute('data-contrast', 'on');
    expect(screen.getByRole('button', { name: 'Turn high contrast off' })).toBeInTheDocument();

    changeInAnotherTab(null);
    expect(document.documentElement).not.toHaveAttribute('data-contrast');
    expect(screen.getByRole('button', { name: 'Turn high contrast on' })).toBeInTheDocument();
  });

  it('returns to system contrast even if storage is unavailable', async () => {
    const user = userEvent.setup();
    localStorage.setItem(CONTRAST_STORAGE_KEY, 'off');
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('Storage unavailable');
    });
    renderWithIntl(<ThemeToggle />);

    await user.click(screen.getByRole('button', { name: 'Use system contrast setting' }));
    expect(document.documentElement).not.toHaveAttribute('data-contrast');
    expect(screen.getByRole('button', { name: 'Turn high contrast on' })).toBeInTheDocument();
  });
});
