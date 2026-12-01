// The status selector in BookItem (US3). BookItem uses an RTK Query mutation, so the tests render
// the real list page with a real store and the MSW fake server.
import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { bookStore, makeBook } from '../msw/book-store.ts';
import { patchFailsWith, patchIsSlow } from '../msw/handlers.ts';
import { server } from '../msw/server.ts';
import { renderRoute } from '../render-with-providers.tsx';

const MSG_STATUS_FAILED = 'Не удалось изменить статус. Попробуйте ещё раз.';

function seedDune() {
  const book = makeBook({ title: 'Дюна', author: 'Фрэнк Герберт', status: 'want_to_read' });
  bookStore.reset([book]);
  return book;
}

async function findSelect(title: string) {
  return screen.findByRole<HTMLSelectElement>('combobox', { name: `Статус книги «${title}»` });
}

/** The status shown as text in the item (FR-019), not the option text in the selector. */
function statusText(select: HTMLElement): string | null | undefined {
  return select.closest('li')?.querySelector('.book-item__status')?.textContent;
}

describe('BookItem: status selector (US3)', () => {
  it('is a labeled native select with the current status selected (FR-018)', async () => {
    seedDune();
    renderRoute('/');

    const select = await findSelect('Дюна');
    expect(select.tagName).toBe('SELECT');
    expect(select).toHaveValue('want_to_read');
    expect(
      within(select).getByRole<HTMLOptionElement>('option', { name: 'Хочу прочитать' }).selected,
    ).toBe(true);
    expect(
      within(select)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Хочу прочитать', 'Читаю', 'Прочитано']);
    expect(statusText(select)).toBe('Статус: Хочу прочитать');
  });

  it('can be reached and changed with the keyboard; sends one PATCH and shows the saved status (FR-017)', async () => {
    const book = seedDune();
    const { user } = renderRoute('/');
    const select = await findSelect('Дюна');

    // Tab until the selector has focus (the links and filter radios come first).
    for (let step = 0; step < 10 && document.activeElement !== select; step += 1) {
      await user.tab();
    }
    expect(select).toHaveFocus();

    // user-event does not change a native select's value with arrow keys in jsdom (analysis U1);
    // real arrow-key use is checked manually (quickstart).
    await user.selectOptions(select, 'Читаю');

    await waitFor(() => expect(statusText(select)).toBe('Статус: Читаю'));
    expect(select).toHaveValue('reading');
    const patches = bookStore.requests('PATCH');
    expect(patches).toHaveLength(1);
    expect(patches[0]?.url.pathname).toBe(`/api/books/${book.id}`);
    expect(bookStore.all()[0]?.status).toBe('reading');
    // The list was loaded again after the change (FR-013).
    expect(bookStore.listRequests(null).length).toBeGreaterThanOrEqual(2);
  });

  it('is disabled and shows the saved status while the request is pending (no optimistic update)', async () => {
    seedDune();
    server.use(patchIsSlow(200));
    const { user } = renderRoute('/');
    const select = await findSelect('Дюна');

    await user.selectOptions(select, 'Прочитано');

    await waitFor(() => expect(select).toBeDisabled());
    expect(select).toHaveValue('want_to_read');
    expect(statusText(select)).toBe('Статус: Хочу прочитать');

    await waitFor(() => expect(select).toHaveValue('read'));
    await waitFor(() => expect(select).toBeEnabled());
    expect(statusText(select)).toBe('Статус: Прочитано');
  });

  it.each([
    ['a 500 response', 500],
    ['a network error', 0],
  ])(
    'on %s shows an error linked to the selector and keeps the saved status (US3-4, FR-014)',
    async (_name, status) => {
      seedDune();
      server.use(patchFailsWith(status));
      const { user } = renderRoute('/');
      const select = await findSelect('Дюна');

      await user.selectOptions(select, 'Читаю');

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(MSG_STATUS_FAILED);
      expect(select.closest('li')).toContainElement(alert);
      expect(select).toHaveAccessibleDescription(MSG_STATUS_FAILED);
      expect(select).toHaveAttribute('aria-describedby', alert.id);
      await waitFor(() => expect(select).toBeEnabled());
      expect(select).toHaveValue('want_to_read');
      expect(statusText(select)).toBe('Статус: Хочу прочитать');
      expect(bookStore.all()[0]?.status).toBe('want_to_read');
    },
  );

  it('clears the error on the next attempt, and that attempt can succeed', async () => {
    seedDune();
    server.use(patchFailsWith(500));
    const { user } = renderRoute('/');
    const select = await findSelect('Дюна');

    await user.selectOptions(select, 'Читаю');
    expect(await screen.findByRole('alert')).toHaveTextContent(MSG_STATUS_FAILED);
    await waitFor(() => expect(select).toBeEnabled());

    server.resetHandlers();
    await user.selectOptions(select, 'Читаю');

    await waitFor(() => expect(statusText(select)).toBe('Статус: Читаю'));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(select).not.toHaveAttribute('aria-describedby');
  });
});
