import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { addBookFormSlice } from './add-book-form-slice.ts';
import { booksApi } from './books-api.ts';

/** Creates a new store. The app creates one; each test creates its own. */
export function makeStore() {
  return configureStore({
    reducer: {
      [booksApi.reducerPath]: booksApi.reducer,
      [addBookFormSlice.name]: addBookFormSlice.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(booksApi.middleware),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
