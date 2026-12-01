// Draft values and field errors of the add-book form (data-model.md "Frontend state",
// BR-13). Reducers are pure; the rules themselves live in lib/book-form.ts.
import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { BookStatus } from '@reading-list/shared';
import { EMPTY_DRAFT, type BookDraft, type FieldErrors } from '../lib/book-form.ts';

export interface AddBookFormState extends BookDraft {
  fieldErrors: FieldErrors;
}

export type FieldChange =
  { field: 'title' | 'author'; value: string } | { field: 'status'; value: BookStatus };

const initialState: AddBookFormState = { ...EMPTY_DRAFT, fieldErrors: {} };

export const addBookFormSlice = createSlice({
  name: 'addBookForm',
  initialState,
  reducers: {
    /** Editing a field clears that field's error only. */
    fieldChanged(state, action: PayloadAction<FieldChange>) {
      const change = action.payload;
      if (change.field === 'status') state.status = change.value;
      else state[change.field] = change.value;
      const { [change.field]: _cleared, ...otherErrors } = state.fieldErrors;
      state.fieldErrors = otherErrors;
    },
    /** Client-side validation failed; the draft is kept. */
    validationFailed(state, action: PayloadAction<FieldErrors>) {
      state.fieldErrors = action.payload;
    },
    /** The server answered VALIDATION_ERROR; the draft is kept. */
    serverValidationFailed(state, action: PayloadAction<FieldErrors>) {
      state.fieldErrors = action.payload;
    },
    saveSucceeded() {
      return initialState;
    },
  },
});

export const { fieldChanged, validationFailed, serverValidationFailed, saveSucceeded } =
  addBookFormSlice.actions;

interface StateWithAddBookForm {
  addBookForm: AddBookFormState;
}

const selectForm = (state: StateWithAddBookForm) => state.addBookForm;

export const selectAddBookDraft = createSelector(
  [selectForm],
  ({ title, author, status }): BookDraft => ({ title, author, status }),
);

export const selectAddBookFieldErrors = (state: StateWithAddBookForm) =>
  state.addBookForm.fieldErrors;
