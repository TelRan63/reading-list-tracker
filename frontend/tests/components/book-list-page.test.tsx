import { screen, waitFor, within } from '@testing-library/react';
import type { Book } from '@reading-list/shared';
import { describe, expect, it } from 'vitest';
import { bookStore, makeBook } from '../msw/book-store.ts';
import { renderRoute } from '../render-with-providers.tsx';
import { itemAt } from '../test-utils.ts';

/** Five books, newest first: two "reading", two "want_to_read", one "read". */
function seedBooks(): Book[] {
  const books = [
    makeBook({ title: 'Пятая', status: 'reading', createdAt: '2026-05-01T00:00:00.000Z' }),
    makeBook({ title: 'Четвёртая', status: 'want_to_read', createdAt: '2026-04-01T00:00:00.000Z' }),
    makeBook({ title: 'Третья', status: 'reading', createdAt: '2026-03-01T00:00:00.000Z' }),
    makeBook({ title: 'Вторая', status: 'read', createdAt: '2026-02-01T00:00:00.000Z' }),
    makeBook({ title: 'Первая', status: 'want_to_read', createdAt: '2026-01-01T00:00:00.000Z' }),
  ];
  bookStore.reset(books);
  return books;
}

/** Titles shown in the list, in order (waits until the list matches `expected`). */
async function expectTitles(expected: string[]) {
  await waitFor(() => {
    const list = screen.queryByRole('list', { name: 'Список книг' });
    const titles = list
      ? within(list)
          .getAllByRole('listitem')
          .map((item) => item.querySelector('.book-item__title')?.textContent)
      : [];
    expect(titles).toEqual(expected);
  });
}

function radio(name: string) {
  return screen.getByRole('radio', { name });
}

describe('BookListPage: list and filter (US2)', () => {
  it('shows all books, newest first (US2-5, FR-008)', async () => {
    seedBooks();
    renderRoute('/');

    await expectTitles(['Пятая', 'Четвёртая', 'Третья', 'Вторая', 'Первая']);
    expect(radio('Все')).toBeChecked();
  });

  it('shows exactly the books with the chosen status; "Все" shows all again (US2-1, US2-2)', async () => {
    seedBooks();
    const { user, router } = renderRoute('/');
    await expectTitles(['Пятая', 'Четвёртая', 'Третья', 'Вторая', 'Первая']);

    await user.click(radio('Читаю'));
    await expectTitles(['Пятая', 'Третья']);
    expect(router.state.location.search).toBe('?status=reading');

    await user.click(radio('Все'));
    await expectTitles(['Пятая', 'Четвёртая', 'Третья', 'Вторая', 'Первая']);
    expect(router.state.location.search).toBe('');
  });

  it('shows a "no books with this status" message, not the empty-list message (US2-3)', async () => {
    bookStore.reset([makeBook({ status: 'reading' })]);
    const { user } = renderRoute('/');
    await expectTitles(['Книга']);

    await user.click(radio('Прочитано'));

    expect(await screen.findByText('Нет книг со статусом «Прочитано».')).toBeInTheDocument();
    expect(screen.queryByText(/Список пуст/)).toBeNull();
  });

  it('shows an empty-list message with a link to add the first book (US2-4, FR-010)', async () => {
    bookStore.reset([]);
    const { user, router } = renderRoute('/');

    expect(await screen.findByText(/Список пуст\./)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Добавить первую книгу' }));
    expect(router.state.location.pathname).toBe('/books/new');
  });

  it('opens with the filter from the address (US2-6, FR-009a)', async () => {
    seedBooks();
    renderRoute('/?status=reading');

    await expectTitles(['Пятая', 'Третья']);
    expect(radio('Читаю')).toBeChecked();
  });

  it('moves between filters with Back and Forward (US2-7, FR-009a)', async () => {
    seedBooks();
    const { user, router } = renderRoute('/');
    await expectTitles(['Пятая', 'Четвёртая', 'Третья', 'Вторая', 'Первая']);

    await user.click(radio('Читаю'));
    await expectTitles(['Пятая', 'Третья']);
    await user.click(radio('Прочитано'));
    await expectTitles(['Вторая']);

    await router.navigate(-1);
    await waitFor(() => expect(radio('Читаю')).toBeChecked());
    await expectTitles(['Пятая', 'Третья']);

    await router.navigate(1);
    await waitFor(() => expect(radio('Прочитано')).toBeChecked());
    await expectTitles(['Вторая']);
  });

  it('selects "Все" without an error for an unknown filter value (FR-009a)', async () => {
    seedBooks();
    renderRoute('/?status=unknown');

    await expectTitles(['Пятая', 'Четвёртая', 'Третья', 'Вторая', 'Первая']);
    expect(radio('Все')).toBeChecked();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('loads the list again on each filter change, including changes by other people (FR-013)', async () => {
    seedBooks();
    const { user } = renderRoute('/');
    await expectTitles(['Пятая', 'Четвёртая', 'Третья', 'Вторая', 'Первая']);

    // Another person adds a book; this page is not told about it.
    bookStore.add(
      makeBook({ title: 'Новая', status: 'reading', createdAt: '2026-06-01T00:00:00.000Z' }),
    );

    await user.click(radio('Читаю'));
    await expectTitles(['Новая', 'Пятая', 'Третья']);
    await user.click(radio('Все'));
    await expectTitles(['Новая', 'Пятая', 'Четвёртая', 'Третья', 'Вторая', 'Первая']);

    expect(bookStore.listRequests(null)).toHaveLength(2);
    expect(bookStore.listRequests('reading')).toHaveLength(1);
  });
});

/** Title, author, and status text of each book in the list, in order. */
function shownBooks() {
  const list = screen.queryByRole('list', { name: 'Список книг' });
  return list
    ? within(list)
        .getAllByRole('listitem')
        .map((item) => ({
          title: item.querySelector('.book-item__title')?.textContent,
          author: item.querySelector('.book-item__author')?.textContent,
          status: item.querySelector('.book-item__status .stamp')?.textContent,
        }))
    : [];
}

describe('BookListPage: change the status (US3)', () => {
  it('keeps the title, author, and position of the changed book (US3-1, FR-012)', async () => {
    seedBooks();
    const { user } = renderRoute('/');
    await expectTitles(['Пятая', 'Четвёртая', 'Третья', 'Вторая', 'Первая']);
    const before = shownBooks();

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Статус книги «Четвёртая»' }),
      'Читаю',
    );

    await waitFor(() => expect(itemAt(shownBooks(), 1).status).toBe('Читаю'));
    const after = shownBooks();
    expect(after.map(({ title, author }) => ({ title, author }))).toEqual(
      before.map(({ title, author }) => ({ title, author })),
    );
    expect(after.map(({ status }) => status)).toEqual([
      'Читаю',
      'Читаю',
      'Читаю',
      'Прочитано',
      'Хочу прочитать',
    ]);
  });

  it('removes a book from the filtered view after its status changes; the new filter shows it (US3-2)', async () => {
    seedBooks();
    const { user } = renderRoute('/?status=reading');
    await expectTitles(['Пятая', 'Третья']);

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Статус книги «Третья»' }),
      'Прочитано',
    );
    await expectTitles(['Пятая']);

    await user.click(radio('Прочитано'));
    await expectTitles(['Третья', 'Вторая']);
  });
});
