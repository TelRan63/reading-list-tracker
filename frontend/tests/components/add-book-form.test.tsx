import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { AddBookForm } from '../../src/components/add-book-form.tsx';
import { makeStore } from '../../src/store/store.ts';

function renderForm(props: { isSaving?: boolean } = {}) {
  const onSubmit = vi.fn();
  const user = userEvent.setup();
  render(
    <Provider store={makeStore()}>
      <AddBookForm isSaving={props.isSaving ?? false} onSubmit={onSubmit} />
    </Provider>,
  );
  return { onSubmit, user };
}

describe('AddBookForm', () => {
  it('has labeled fields; the status starts as "Хочу прочитать" (FR-018, FR-003)', () => {
    renderForm();

    expect(screen.getByLabelText('Название')).toHaveValue('');
    expect(screen.getByLabelText('Автор')).toHaveValue('');
    expect(screen.getByLabelText('Статус')).toHaveDisplayValue('Хочу прочитать');
  });

  it('does not submit empty fields and links each message to its field (FR-004, FR-018)', async () => {
    const { onSubmit, user } = renderForm();

    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(onSubmit).not.toHaveBeenCalled();
    const title = screen.getByLabelText('Название');
    const author = screen.getByLabelText('Автор');
    expect(title).toHaveAttribute('aria-invalid', 'true');
    expect(title).toHaveAccessibleDescription('Укажите название книги.');
    expect(author).toHaveAttribute('aria-invalid', 'true');
    expect(author).toHaveAccessibleDescription('Укажите автора книги.');
  });

  it('removes a field’s message when the user edits that field', async () => {
    const { user } = renderForm();
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    await user.type(screen.getByLabelText('Название'), 'Д');

    expect(screen.getByLabelText('Название')).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByText('Укажите название книги.')).toBeNull();
    expect(screen.getByText('Укажите автора книги.')).toBeInTheDocument();
  });

  it('can be filled in and submitted with the keyboard only (FR-017)', async () => {
    const { onSubmit, user } = renderForm();

    await user.tab();
    expect(screen.getByLabelText('Название')).toHaveFocus();
    await user.keyboard('  Дюна ');
    await user.tab();
    expect(screen.getByLabelText('Автор')).toHaveFocus();
    await user.keyboard('Фрэнк Герберт{Enter}');

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Дюна',
      author: 'Фрэнк Герберт',
      status: 'want_to_read',
    });
  });

  it('sends the chosen status', async () => {
    const { onSubmit, user } = renderForm();
    await user.type(screen.getByLabelText('Название'), 'Дюна');
    await user.type(screen.getByLabelText('Автор'), 'Фрэнк Герберт');
    await user.selectOptions(screen.getByLabelText('Статус'), 'Читаю');

    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ status: 'reading' }));
  });

  it('disables the save button while saving', () => {
    renderForm({ isSaving: true });

    expect(screen.getByRole('button', { name: /Сохран/ })).toBeDisabled();
  });
});
