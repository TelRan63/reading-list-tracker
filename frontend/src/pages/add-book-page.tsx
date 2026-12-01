// The add-book page: saves the form's request and returns to the list on success. On failure the
// user stays here, the draft is kept, and an error is shown (FR-014, Edge Cases).
import type { CreateBookRequest } from '@reading-list/shared';
import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { AddBookForm } from '../components/add-book-form.tsx';
import { toFormErrors } from '../lib/api-errors.ts';
import { saveSucceeded, serverValidationFailed } from '../store/add-book-form-slice.ts';
import { useCreateBookMutation } from '../store/books-api.ts';
import { useAppDispatch } from '../store/store.ts';

export function AddBookPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [createBook, { isLoading }] = useCreateBookMutation();
  const [generalError, setGeneralError] = useState<string | null>(null);
  // Blocks a second submit before React has re-rendered the disabled button.
  const saving = useRef(false);

  async function handleSubmit(request: CreateBookRequest) {
    if (saving.current) return;
    saving.current = true;
    setGeneralError(null);
    try {
      await createBook(request).unwrap();
      dispatch(saveSucceeded());
      await navigate('/');
    } catch (error) {
      const { fieldErrors, generalError: message } = toFormErrors(error);
      if (message) setGeneralError(message);
      else dispatch(serverValidationFailed(fieldErrors));
    } finally {
      saving.current = false;
    }
  }

  return (
    <main className="page page--narrow">
      <p className="page__back">
        <Link to="/">Назад к списку</Link>
      </p>
      <h1>Добавить книгу</h1>
      {generalError ? (
        <p role="alert" className="notice notice--error">
          {generalError}
        </p>
      ) : null}
      <AddBookForm isSaving={isLoading} onSubmit={(request) => void handleSubmit(request)} />
    </main>
  );
}
