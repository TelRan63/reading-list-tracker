import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BookList } from '../../src/components/book-list.tsx';
import { makeBook } from '../msw/book-store.ts';
import { itemAt } from '../test-utils.ts';

describe('BookList and BookItem', () => {
  it('shows each book as a list item with title, author, and status as text (FR-019)', () => {
    const books = [
      makeBook({ title: 'Дюна', author: 'Фрэнк Герберт', status: 'reading' }),
      makeBook({ title: 'Мастер и Маргарита', author: 'Михаил Булгаков', status: 'read' }),
    ];
    render(<BookList books={books} />);

    const items = within(screen.getByRole('list', { name: 'Список книг' })).getAllByRole(
      'listitem',
    );
    expect(items).toHaveLength(2);
    expect(within(itemAt(items, 0)).getByText('Дюна')).toBeInTheDocument();
    expect(within(itemAt(items, 0)).getByText('Фрэнк Герберт')).toBeInTheDocument();
    expect(within(itemAt(items, 0)).getByText('Читаю')).toBeInTheDocument();
    expect(within(itemAt(items, 1)).getByText('Прочитано')).toBeInTheDocument();
  });

  it('shows user text as plain text, not as HTML (constitution V)', () => {
    const { container } = render(
      <BookList
        books={[makeBook({ title: '<script>alert(1)</script>', author: '<b>Автор</b>' })]}
      />,
    );

    expect(screen.getByText('<script>alert(1)</script>')).toBeInTheDocument();
    expect(screen.getByText('<b>Автор</b>')).toBeInTheDocument();
    expect(container.querySelector('script, b')).toBeNull();
  });
});
