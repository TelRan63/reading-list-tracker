// RTK Query API for the books resource (research R6). Endpoints are added by the user stories;
// mutations invalidate the "Book" tag so the list is loaded again after each change (FR-013).
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const booksApi = createApi({
  reducerPath: 'booksApi',
  // An absolute URL on the page's own origin: the browser (through the Vite proxy in development)
  // and Node's fetch in tests both accept it, while Node rejects a relative "/api".
  baseQuery: fetchBaseQuery({ baseUrl: new URL('/api', globalThis.location.origin).href }),
  tagTypes: ['Book'],
  endpoints: () => ({}),
});
