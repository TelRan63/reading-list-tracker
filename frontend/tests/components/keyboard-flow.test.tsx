// SC-006, FR-017, FR-018: the whole app can be used with the keyboard only. The test moves
// with Tab and activates controls with Enter and arrow keys; it does not click anything. It
// also checks that each control it reaches has an accessible name.
import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { bookStore, makeBook } from '../msw/book-store.ts';
import { renderRoute } from '../render-with-providers.tsx';
import { itemAt } from '../test-utils.ts';

/** Titles shown in the list, in order (an empty array when there is no list). */
function shownTitles(): (string | null | undefined)[] {
  const list = screen.queryByRole('list', { name: 'Список книг' });
  return list
    ? within(list)
        .getAllByRole('listitem')
        .map((item) => item.querySelector('.book-item__title')?.textContent)
    : [];
}

describe('Keyboard-only flow (SC-006, FR-017, FR-018)', () => {
  it('adds a book, filters the list, and changes the status using only the keyboard', async () => {
    bookStore.reset([makeBook({ title: 'Старая книга', author: 'Кто-то', status: 'reading' })]);
    const { user, router } = renderRoute('/');
    await waitFor(() => expect(shownTitles()).toEqual(['Старая книга']));

    // List page: the first stop is the "Добавить книгу" link.
    await user.tab();
    const addLink = screen.getByRole('link', { name: 'Добавить книгу' });
    expect(addLink).toHaveFocus();
    expect(addLink).toHaveAccessibleName('Добавить книгу');
    await user.keyboard('{Enter}');
    await waitFor(() => expect(router.state.location.pathname).toBe('/books/new'));

    // Add-book page: "Назад к списку", then Название, Автор, Статус, Сохранить.
    await user.tab();
    const backLink = screen.getByRole('link', { name: 'Назад к списку' });
    expect(backLink).toHaveFocus();
    expect(backLink).toHaveAccessibleName('Назад к списку');

    await user.tab();
    const title = screen.getByRole('textbox', { name: 'Название' });
    expect(title).toHaveFocus();
    expect(title).toHaveAccessibleName('Название');
    await user.keyboard('Мастер и Маргарита');

    await user.tab();
    const author = screen.getByRole('textbox', { name: 'Автор' });
    expect(author).toHaveFocus();
    expect(author).toHaveAccessibleName('Автор');
    await user.keyboard('Михаил Булгаков');

    await user.tab();
    const status = screen.getByRole('combobox', { name: 'Статус' });
    expect(status).toHaveFocus();
    expect(status).toHaveAccessibleName('Статус');
    // Keep the default status "Хочу прочитать".
    expect(status).toHaveDisplayValue('Хочу прочитать');

    await user.tab();
    const save = screen.getByRole('button', { name: 'Сохранить' });
    expect(save).toHaveFocus();
    expect(save).toHaveAccessibleName('Сохранить');
    await user.keyboard('{Enter}');

    // Back on the list, with the new book first.
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    await waitFor(() => expect(shownTitles()).toEqual(['Мастер и Маргарита', 'Старая книга']));

    // The page is new, so focus starts again from the top: link, then the filter group.
    await user.tab();
    expect(screen.getByRole('link', { name: 'Добавить книгу' })).toHaveFocus();
    await user.tab();
    const all = screen.getByRole('radio', { name: 'Все' });
    expect(all).toHaveFocus();
    expect(all).toHaveAccessibleName('Все');
    expect(screen.getByRole('group', { name: 'Фильтр по статусу' })).toContainElement(all);

    await user.keyboard('{ArrowRight}');
    const wantToRead = screen.getByRole('radio', { name: 'Хочу прочитать' });
    expect(wantToRead).toHaveFocus();
    expect(wantToRead).toBeChecked();
    expect(wantToRead).toHaveAccessibleName('Хочу прочитать');
    await waitFor(() => expect(shownTitles()).toEqual(['Мастер и Маргарита']));
    expect(router.state.location.search).toBe('?status=want_to_read');

    // From the checked radio, Tab leaves the group and reaches the book's status select.
    await user.tab();
    const bookStatus = screen.getByRole('combobox', { name: 'Статус книги «Мастер и Маргарита»' });
    expect(bookStatus).toHaveFocus();
    expect(bookStatus).toHaveAccessibleName('Статус книги «Мастер и Маргарита»');
    // user-event does not change a native <select> with arrow keys in jsdom, so the option is
    // chosen with selectOptions on the select that already has keyboard focus.
    await user.selectOptions(bookStatus, 'Читаю');

    // Confirmed by the server: the book leaves the "Хочу прочитать" view...
    expect(await screen.findByText('Нет книг со статусом «Хочу прочитать».')).toBeInTheDocument();
    expect(bookStore.all().find((book) => book.title === 'Мастер и Маргарита')?.status).toBe(
      'reading',
    );

    // ...and shows "Читаю" under the "Читаю" filter, reached again with the keyboard.
    await user.tab();
    expect(screen.getByRole('link', { name: 'Добавить книгу' })).toHaveFocus();
    await user.tab();
    expect(wantToRead).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    const reading = screen.getByRole('radio', { name: 'Читаю' });
    expect(reading).toHaveFocus();
    expect(reading).toBeChecked();
    expect(reading).toHaveAccessibleName('Читаю');
    await waitFor(() => expect(shownTitles()).toEqual(['Мастер и Маргарита', 'Старая книга']));
    const list = screen.getByRole('list', { name: 'Список книг' });
    const first = itemAt(within(list).getAllByRole('listitem'), 0);
    expect(first.querySelector('.book-item__status')).toHaveTextContent('Статус: Читаю');
  });
});
