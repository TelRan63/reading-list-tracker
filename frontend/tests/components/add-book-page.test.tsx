import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { bookStore } from '../msw/book-store.ts';
import { postFailsWith, postIsSlow } from '../msw/handlers.ts';
import { server } from '../msw/server.ts';
import { renderRoute } from '../render-with-providers.tsx';
import { itemAt } from '../test-utils.ts';

async function fillForm(
  user: ReturnType<typeof renderRoute>['user'],
  title: string,
  author: string,
) {
  await user.type(screen.getByLabelText('Название'), title);
  await user.type(screen.getByLabelText('Автор'), author);
}

describe('AddBookPage', () => {
  it('saves the book, returns to the list, and shows the book first (US1-1)', async () => {
    const { user, router } = renderRoute('/books/new');
    expect(screen.getByRole('heading', { name: 'Добавить книгу' })).toBeInTheDocument();

    await fillForm(user, 'Мастер и Маргарита', 'Михаил Булгаков');
    await user.selectOptions(screen.getByLabelText('Статус'), 'Хочу прочитать');
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(router.state.location.search).toBe('');
    const list = await screen.findByRole('list', { name: 'Список книг' });
    const first = itemAt(within(list).getAllByRole('listitem'), 0);
    expect(within(first).getByText('Мастер и Маргарита')).toBeInTheDocument();
    expect(within(first).getByText('Михаил Булгаков')).toBeInTheDocument();
    // The status text, not the option of the same name in the status selector.
    expect(first.querySelector('.book-item__status')).toHaveTextContent('Статус: Хочу прочитать');
  });

  it('on a server error shows a message, stays on the page, and keeps the values (FR-014)', async () => {
    server.use(postFailsWith(500));
    const { user, router } = renderRoute('/books/new');

    await fillForm(user, 'Дюна', 'Фрэнк Герберт');
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не удалось сохранить книгу. Попробуйте ещё раз.',
    );
    expect(router.state.location.pathname).toBe('/books/new');
    expect(screen.getByLabelText('Название')).toHaveValue('Дюна');
    expect(screen.getByLabelText('Автор')).toHaveValue('Фрэнк Герберт');
  });

  it('on a network error shows the same message and keeps the values', async () => {
    server.use(postFailsWith(0));
    const { user } = renderRoute('/books/new');

    await fillForm(user, 'Дюна', 'Фрэнк Герберт');
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось сохранить книгу.');
    expect(screen.getByLabelText('Название')).toHaveValue('Дюна');
  });

  it('shows a VALIDATION_ERROR message from the server next to its field', async () => {
    server.use(
      postFailsWith(400, {
        code: 'VALIDATION_ERROR',
        message: 'Проверьте введённые данные.',
        details: [{ field: 'author', message: 'Сообщение сервера об авторе.' }],
      }),
    );
    const { user } = renderRoute('/books/new');

    await fillForm(user, 'Дюна', 'Фрэнк Герберт');
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    await waitFor(() =>
      expect(screen.getByLabelText('Автор')).toHaveAccessibleDescription(
        'Сообщение сервера об авторе.',
      ),
    );
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('creates only one book when save is clicked twice quickly (Edge Cases)', async () => {
    server.use(postIsSlow());
    const { user, router } = renderRoute('/books/new');

    await fillForm(user, 'Дюна', 'Фрэнк Герберт');
    const save = screen.getByRole('button', { name: 'Сохранить' });
    await user.click(save);
    await user.click(save);

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(bookStore.requests('POST')).toHaveLength(1);
  });

  it('has a "Назад к списку" link to the list', async () => {
    const { user, router } = renderRoute('/books/new');

    await user.click(screen.getByRole('link', { name: 'Назад к списку' }));

    expect(router.state.location.pathname).toBe('/');
  });
});
