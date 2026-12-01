import type { Book } from '@reading-list/shared';
import { render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { BookList } from '../../src/components/book-list.tsx';
import { makeStore } from '../../src/store/store.ts';
import { makeBook } from '../msw/book-store.ts';
import { itemAt } from '../test-utils.ts';

/** BookItem uses an RTK Query mutation, so the list needs a real store. */
function renderList(books: readonly Book[]) {
  return render(
    <Provider store={makeStore()}>
      <BookList books={books} />
    </Provider>,
  );
}

/** The status shown as text in an item, not the option of the same name in its selector. */
function statusText(item: HTMLElement) {
  return item.querySelector('.book-item__status');
}

describe('BookList and BookItem', () => {
  it('shows each book as a list item with title, author, and status as text (FR-019)', () => {
    const books = [
      makeBook({ title: 'Дюна', author: 'Фрэнк Герберт', status: 'reading' }),
      makeBook({ title: 'Мастер и Маргарита', author: 'Михаил Булгаков', status: 'read' }),
    ];
    renderList(books);

    const items = within(screen.getByRole('list', { name: 'Список книг' })).getAllByRole(
      'listitem',
    );
    expect(items).toHaveLength(2);
    expect(within(itemAt(items, 0)).getByText('Дюна')).toBeInTheDocument();
    expect(within(itemAt(items, 0)).getByText('Фрэнк Герберт')).toBeInTheDocument();
    expect(statusText(itemAt(items, 0))).toHaveTextContent('Статус: Читаю');
    expect(statusText(itemAt(items, 1))).toHaveTextContent('Статус: Прочитано');
  });

  it('shows user text as plain text, not as HTML (constitution V)', () => {
    const { container } = renderList([
      makeBook({ title: '<script>alert(1)</script>', author: '<b>Автор</b>' }),
    ]);

    expect(screen.getByText('<script>alert(1)</script>')).toBeInTheDocument();
    expect(screen.getByText('<b>Автор</b>')).toBeInTheDocument();
    expect(container.querySelector('script, b')).toBeNull();
  });
});
