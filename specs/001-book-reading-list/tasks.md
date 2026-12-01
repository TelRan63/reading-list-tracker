---

description: "Task list for feature 001-book-reading-list"
---

# Tasks: Book Reading List

**Input**: Design documents from `/specs/001-book-reading-list/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/openapi.yaml, quickstart.md

**Tests**: REQUIRED. Constitution Principle I (Test-First, non-negotiable) applies. In every
phase, each test task comes before the implementation task it covers. Run the test and see it
fail for the right reason before you write the implementation.

**Organization**: Tasks are grouped by user story so that each story can be built and tested
on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: The user story the task belongs to (US1, US2, US3)
- Every task names the exact file path(s)

## Path Conventions

Web application with a shared contract package (plan.md "Project Structure"):
`backend/src/`, `backend/tests/`, `frontend/src/`, `frontend/tests/`, `packages/shared/`.

## Message texts

All error message texts and their code constant names (`MSG_TITLE_REQUIRED`, …) are
defined once in data-model.md, section "Validation errors returned to clients" → "Messages".
Tasks refer to them by key. Backend and frontend MUST use the same texts.

---

## Phase 1: Setup (Shared Infrastructure)

> **Before T001**: work on branch `001-book-reading-list`, not `main` (constitution,
> Development Workflow). Check with `git branch --show-current`.

**Purpose**: Create the npm-workspaces monorepo, tooling, and local database setup.

- [X] T001 Create root `package.json` with npm workspaces `packages/shared`, `backend`, `frontend`; `"private": true`; `engines.node` `">=24 <25"`; scripts `dev` (runs backend and frontend dev servers together), `test` = `npm test --workspaces --if-present` (runs `packages/shared`, `backend`, and `frontend` tests), `lint` = `eslint .`, `typecheck` = `npm run typecheck --workspaces --if-present`, `format` = `prettier --write .`, `generate` = `npm run generate -w packages/shared`, `prepare` = `husky`; and create `.nvmrc` containing `24` (research R1, R2)
- [X] T002 [P] Create `tsconfig.base.json` with `strict: true`, `noUncheckedIndexedAccess: true`, `forceConsistentCasingInFileNames: true`, `skipLibCheck: true`, and `isolatedModules: true`, for every package to extend
- [X] T003 [P] Create `eslint.config.js` (ESLint 10 flat config) per research R12: typescript-eslint strict, `@typescript-eslint/no-explicit-any` = error, `import-x/no-default-export` = error with an override for `vite.config.ts`, `vitest.config.ts`, `eslint.config.js`, `commitlint.config.js`; `eslint-plugin-react-hooks`; `no-restricted-syntax` that bans the `dangerouslySetInnerHTML` JSX attribute; and `no-restricted-imports` that forbids `backend/src/routes/**` from importing `**/models/**`; ignore `packages/shared/src/api-types.ts`, `dist/`, `coverage/`
- [X] T004 [P] Create `.prettierrc.json` and `.prettierignore` (ignore `packages/shared/src/api-types.ts`, `dist/`, `coverage/`, `package-lock.json`)
- [X] T005 [P] Create `commitlint.config.js` extending `@commitlint/config-conventional` and `.husky/commit-msg` that runs `npx --no -- commitlint --edit "$1"`
- [X] T006 [P] Create `docker-compose.yml` (service `mongo`, image `mongo:8`, port `27017`, named volume `mongo-data`) and `.env.example` (`MONGODB_URI=mongodb://localhost:27017/reading-list`, `PORT=3000`); add `.env`, `node_modules/`, `dist/`, `coverage/` to `.gitignore` (research R11)
- [X] T007 [P] Create `packages/shared/package.json` (name `@reading-list/shared`, `"type": "module"`, main/types → `src/index.ts`, devDependencies `openapi-typescript@7`, `vitest@4`, `yaml`; scripts `generate` = `openapi-typescript openapi.yaml -o src/api-types.ts`, `test`, `typecheck`) and `packages/shared/tsconfig.json` extending `../../tsconfig.base.json`
- [X] T008 [P] Create `backend/package.json` (dependencies `express@5`, `mongoose@8`, `express-openapi-validator@5`, `dotenv`, `@reading-list/shared`; devDependencies `vitest@4`, `supertest`, `@types/supertest`, `@types/express`, `mongodb-memory-server`, `tsx`; scripts `dev` = `tsx watch src/main.ts`, `test`, `typecheck`), `backend/tsconfig.json` extending the base config (module `NodeNext`), and `backend/vitest.config.ts` (environment `node`, `NODE_ENV=test`, longer `hookTimeout` for the in-memory MongoDB download)
- [X] T009 [P] Create `frontend/package.json` (dependencies `react@19`, `react-dom@19`, `react-router@7`, `@reduxjs/toolkit@2`, `react-redux@9`, `@reading-list/shared`; devDependencies `vite@7`, `@vitejs/plugin-react`, `vitest@4`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `msw`; scripts `dev`, `build`, `test`, `typecheck`), `frontend/tsconfig.json` (module resolution `bundler`, `jsx: react-jsx`), `frontend/index.html` (`<html lang="ru">`, root `div#root`), `frontend/vite.config.ts` (proxy `/api` → `http://localhost:3000`), and `frontend/vitest.config.ts` (environment `jsdom`, `setupFiles: ['tests/setup.ts']`)
- [X] T010 Run `npm install` at the repository root to create `package-lock.json` and the husky hook; confirm that `npm run lint` and `npm run typecheck` run without configuration errors
- [X] T011 [P] Create `.github/workflows/ci.yml`: on pull request, `npm ci`, `npm run generate`, `npm run typecheck`, `npm run lint`, `npm test`, and commitlint over the pull request's commits (`npx commitlint --from origin/${{ github.base_ref }} --to HEAD`)

**Checkpoint**: `npm install`, `npm run lint`, and `npm run typecheck` work from the root.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Contract and generated types, the `Book` model, the Express app with contract
validation and the error format, and the frontend store, router, and test harness. Every user
story needs these.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Shared contract and types

- [X] T012 Copy `specs/001-book-reading-list/contracts/openapi.yaml` to `packages/shared/openapi.yaml` and run `npm run generate -w packages/shared` to create `packages/shared/src/api-types.ts` (research R3; do not edit the generated file by hand)
- [X] T013 [P] Write failing test `packages/shared/tests/book-statuses.test.ts`: `BOOK_STATUSES` equals `['want_to_read', 'reading', 'read']` in this order, matching the `data-model.md` Reading Status value set, and equals the `BookStatus` enum read (with the `yaml` package) from `packages/shared/openapi.yaml`
- [X] T014 Implement `packages/shared/src/index.ts`: re-export `paths` and `components` from `api-types.ts`; export type aliases `Book`, `BookStatus`, `BookList`, `CreateBookRequest`, `UpdateBookStatusRequest`, `ErrorResponse`, `ErrorDetail`; export `BOOK_STATUSES` as a `readonly` tuple that `satisfies readonly BookStatus[]` (`data-model.md` `Book.status`); make T013 pass

### Backend foundation

- [X] T015 [P] Write failing test `backend/tests/unit/env.test.ts` for `readEnv(source)`: returns `mongodbUri` and `port`; `port` defaults to `3000`; throws a clear error when `MONGODB_URI` is missing or empty, or when `PORT` is not a positive integer
- [X] T016 Implement `backend/src/config/env.ts` (`readEnv`; `.env` is loaded only by the entry point `main.ts`, not here) to make T015 pass
- [X] T017 [P] Write failing test `backend/tests/unit/connect.test.ts` (starts its own `MongoMemoryServer`): after `connectToDatabase(uri)`, `mongoose.get('sanitizeFilter') === true`, `mongoose.get('strictQuery') === true`, and `mongoose.connection.readyState === 1`; after `disconnectFromDatabase()`, `readyState === 0`
- [X] T018 Implement `backend/src/db/connect.ts`: `connectToDatabase(uri)` and `disconnectFromDatabase()`; set `mongoose.set('sanitizeFilter', true)` and `mongoose.set('strictQuery', true)` before connecting (plan Constitution Check V); make T017 pass
- [X] T019 Create test helper `backend/tests/helpers/test-db.ts`: `beforeAll` starts a `MongoMemoryServer` and calls `connectToDatabase`; `afterEach` calls `deleteMany({})` on every model in `mongoose.models` (no native driver use, Constitution V); `afterAll` disconnects and stops the server (research R10)
- [X] T020 [P] Write failing test `backend/tests/unit/book.model.test.ts` (uses `test-db.ts`) for the rules of `data-model.md` `Book._id`, `Book.title`, `Book.author`, `Book.status`, `Book.createdAt`, `Book.updatedAt` and the listed schema options: required fields, trimming, max lengths, the status enum and default, `strict: 'throw'` rejects an unknown field, `createdAt` and `updatedAt` are set, `toJSON` returns `id` as a 24-character hex string with no `_id` and no `__v`
- [X] T021 Implement `backend/src/models/book.model.ts` (`BookModel`, collection `books`) per `data-model.md` Entity: Book — fields `Book._id`, `Book.title`, `Book.author`, `Book.status` (enum from `BOOK_STATUSES` in `@reading-list/shared`), `Book.createdAt`, `Book.updatedAt` — and its schema options (`timestamps`, `strict: 'throw'`, `versionKey: false`, `toJSON` transform); no custom indexes (research R8); make T020 pass
- [X] T022 [P] Write failing test `backend/tests/unit/error-handler.test.ts` for `errorHandler`: an `AppError('BOOK_NOT_FOUND', 404, MSG_BOOK_NOT_FOUND)` → 404 `{ code, message }`; an `AppError` with `details` → body includes `details`; an express-openapi-validator `HttpError` with status 400 and `errors[]` → 400 `VALIDATION_ERROR` with message `MSG_VALIDATION` and one `details` entry per error, where the field name comes from `path` (`/body/title` → `title`, `/query/status` → `status`, `/params/id` → `id`) and the message is the Russian text from data-model.md "Messages": a missing or non-string `title` → `MSG_TITLE_REQUIRED`, `title` over `maxLength` → `MSG_TITLE_TOO_LONG`, the same for `author` (`MSG_AUTHOR_REQUIRED`, `MSG_AUTHOR_TOO_LONG`), any `status` error → `MSG_STATUS_INVALID`, any other field (including an unknown field) → `MSG_VALUE_INVALID`; no English validator text appears in the body; a validator `HttpError` with status 404 → 404 `NOT_FOUND` (`MSG_NOT_FOUND`), 405 → 405 `METHOD_NOT_ALLOWED` (`MSG_METHOD_NOT_ALLOWED`), 415 → 415 `UNSUPPORTED_MEDIA_TYPE` (`MSG_UNSUPPORTED_MEDIA_TYPE`); a JSON parse error (`SyntaxError` with `status` 400) → 400 `VALIDATION_ERROR`; any other error → 500 `INTERNAL_ERROR` with message `MSG_INTERNAL_ERROR` and no stack or internal text
- [X] T023 Implement `backend/src/errors/app-error.ts` (`AppError` with `code`, `status`, `message`, optional `details`, typed with `ErrorResponse` from `@reading-list/shared`) and `backend/src/errors/error-handler.ts` (`errorHandler` Express error middleware, with the message constants from data-model.md "Messages" in `backend/src/errors/messages.ts`) to make T022 pass
- [X] T024 [P] Write failing test `backend/tests/api/app.test.ts` (Supertest against `createApp()`): `POST /api/books` with a malformed JSON body → 400 with `code: 'VALIDATION_ERROR'`; `POST /api/books` with body `{"title":"X","author":"Y","$where":"1"}` → 400 `VALIDATION_ERROR` with a `$where` detail and message `MSG_VALUE_INVALID` (unknown field rejected by the contract, Constitution V); `GET /api/unknown` → 404 `NOT_FOUND`; `DELETE /api/books` → 405 `METHOD_NOT_ALLOWED`; `POST /api/books` and `PATCH /api/books/{id}` with `Content-Type: text/plain` → 415 `UNSUPPORTED_MEDIA_TYPE`; every error body conforms to `ErrorResponse`. If the validator returns a different status for one of these cases, keep the test's intent (a correct 4xx, never 500) and adjust the mapping in the error handler
- [X] T025 Implement `backend/src/app.ts` (`createApp()`): `express.json()`; `OpenApiValidator.middleware` with `apiSpec` = path to `packages/shared/openapi.yaml`, `validateRequests: { allowUnknownQueryParameters: false }`, `validateResponses` on only when `NODE_ENV === 'test'` (merge gate 4); mount the `/api` router from `backend/src/routes/index.ts` (create it with an empty `Router` for now); then `errorHandler`; make T024 pass
- [X] T026 [P] Write failing test `backend/tests/api/server.test.ts` (starts its own `MongoMemoryServer`): `startServer({ mongodbUri, port: 0 })` returns a running HTTP server; a request to its address goes through the full app stack (an unknown address such as `/api/unknown` → 404 `NOT_FOUND`; `GET /api/books` exists only after US1); `stopServer()` closes the HTTP server and sets `mongoose.connection.readyState` to `0`
- [X] T027 Implement `backend/src/server.ts`: export `startServer(env)` (calls `connectToDatabase`, then `createApp().listen(env.port)`, logs the URL) and `stopServer()`; a separate entry point `backend/src/main.ts` loads `dotenv`, calls `readEnv(process.env)` and `startServer`, and calls `stopServer` on `SIGINT`/`SIGTERM`; set the backend `dev` script to `tsx watch src/main.ts`; make T026 pass

### Frontend foundation

- [X] T028 [P] Write failing test `frontend/tests/unit/status.test.ts`: `STATUS_LABELS` maps each code of the `data-model.md` Reading Status value set to its Russian label; `statusLabel(code)` returns the label; `STATUS_OPTIONS` lists `{ value, label }` in the order `want_to_read`, `reading`, `read`
- [X] T029 Implement `frontend/src/lib/status.ts` (`STATUS_LABELS`, `statusLabel`, `STATUS_OPTIONS`, using `BOOK_STATUSES` from `@reading-list/shared`; labels live only here) to make T028 pass
- [X] T030 Create `frontend/src/store/books-api.ts`: `booksApi = createApi({ reducerPath: 'booksApi', baseQuery: fetchBaseQuery({ baseUrl: '/api' }), tagTypes: ['Book'], endpoints: () => ({}) })`; story phases add the endpoints (research R6)
- [X] T031 Create `frontend/src/store/store.ts`: `makeStore()` with `configureStore` (the `booksApi` reducer and middleware); export types `RootState`, `AppStore`, `AppDispatch` and hooks `useAppDispatch`, `useAppSelector` (`withTypes`)
- [X] T032 Create the frontend test harness: `frontend/tests/msw/server.ts` (`setupServer`), `frontend/tests/msw/handlers.ts` (an in-memory book store with `reset(books)`, seeded with the `Book` example from `packages/shared/openapi.yaml`; story phases add the handlers), `frontend/tests/setup.ts` (imports `@testing-library/jest-dom/vitest`; MSW `listen({ onUnhandledRequest: 'error' })`, `resetHandlers`, `close`), and `frontend/tests/render-with-providers.tsx` (`renderRoute(path)` that creates `makeStore()` and `createMemoryRouter(routes, { initialEntries: [path] })`, renders `<Provider>` + `<RouterProvider>`, and returns the store, router, and a `userEvent.setup()` instance)
- [X] T033 [P] Write failing test `frontend/tests/components/not-found-page.test.tsx`: `renderRoute('/unknown-page')` shows the heading "Страница не найдена" and a link "К списку книг" with `href="/"` (quickstart scenario 5b)
- [X] T034 Implement `frontend/src/pages/not-found-page.tsx` (`NotFoundPage`), `frontend/src/router.tsx` (export `routes` array with `'*'` → `NotFoundPage`, and `createAppRouter()` using `createBrowserRouter(routes)`; named page components only, no `React.lazy`), `frontend/src/app.tsx` (`App`: `<Provider store>` + `<RouterProvider router>`), and `frontend/src/main.tsx` (creates store and router, renders `<App />` into `#root`); make T033 pass

**Checkpoint**: `npm test`, `npm run typecheck`, and `npm run lint` pass. The backend starts
with `npm run dev -w backend` against Docker MongoDB; the frontend shows the not-found page.

---

## Phase 3: User Story 1 - Add a book to the reading list (Priority: P1) 🎯 MVP

**Goal**: A user opens `/books/new`, enters a title, an author, and a status (default
"Хочу прочитать"), and saves. The book is stored in MongoDB and shown at the top of the list
at `/`.

**Independent Test**: add a book with a title, an author, and a status; confirm that the list at
`/` shows exactly those values, and that the book is still there after a page reload
(quickstart scenarios 2–6).

### Tests for User Story 1 ⚠️ (write first, see them fail)

- [X] T035 [P] [US1] Write failing test `backend/tests/unit/book-rules.test.ts` for `validateCreateBook(input)`: every expected case and every error/edge case of BR-1 to BR-8 in `data-model.md`, with the exact messages `MSG_TITLE_REQUIRED`, `MSG_TITLE_TOO_LONG`, `MSG_AUTHOR_REQUIRED`, `MSG_AUTHOR_TOO_LONG`, `MSG_STATUS_INVALID` from data-model.md "Messages"; a valid result returns the trimmed values and the status (default `want_to_read`); an invalid result returns all `details` together (BR-6); Cyrillic, Latin, digits, and punctuation are kept as entered
- [X] T036 [P] [US1] Write failing test `backend/tests/unit/book.service.test.ts` (uses `test-db.ts`): `createBook` trims values, applies the default status, saves, and returns a `Book` DTO (`id`, ISO date strings); invalid input throws `AppError` `VALIDATION_ERROR` (400) with all `details` and saves nothing; two books with the same title and author are both saved; `listBooks()` returns all books ordered by `createdAt` descending, then `_id` descending (BR-9, including the same-`createdAt` tie-break)
- [X] T037 [P] [US1] Write failing test `backend/tests/api/books.create.test.ts` (Supertest, `test-db.ts`, response validation on): `POST /api/books` → 201 with `Location: /api/books/{id}` and a `Book` body; `"  Дюна "` → `"Дюна"`; status omitted → `want_to_read`; each status code accepted; 400 `VALIDATION_ERROR` with `details` for title `""`, `"   "`, missing title, a 201-character title (message states 200), a 101-character author (message states 100), empty title and author together (two `details`), an empty title with a 101-character author (two `details`, BR-6), a 1001-character title (`MSG_TITLE_TOO_LONG`), status `"done"`, `""`, `"Читаю"`; for every 400 above, each `details[].message` equals the Russian text from data-model.md "Messages" (no English validator text); a title of exactly 200 characters with outer spaces → 201
- [X] T038 [P] [US1] Write failing test `backend/tests/api/books.list.test.ts` (Supertest, `test-db.ts`): `GET /api/books` on an empty database → 200 `{ "items": [] }`; after three books are created, `items` are newest first and every item conforms to the `Book` schema
- [X] T039 [P] [US1] Add MSW handlers to `frontend/tests/msw/handlers.ts` for `GET /api/books` (newest first) and `POST /api/books` (applies the same validation and messages as the backend and returns `ErrorResponse` on failure); add helper handlers `postFailsWith(status, body)` and `postIsSlow()` for error and double-submission tests
- [X] T040 [P] [US1] Write failing test `frontend/tests/unit/book-form.test.ts` for `validateBookForm(draft)`: the same rules and messages as T035 for BR-1 to BR-6 (trim, required, 200/100 limits, all errors together) and `toCreateBookRequest(draft)` returns trimmed values with the selected status (BR-7)
- [X] T041 [P] [US1] Write failing test `frontend/tests/unit/api-errors.test.ts` for `toFormErrors(error)` → `{ fieldErrors, generalError }`: a `VALIDATION_ERROR` response maps `details` to `fieldErrors` `{ title?, author?, status? }`; `details` for other fields are ignored; when no detail is about a form field, or for any other error (500, network `FETCH_ERROR`), `generalError` is the general message "Не удалось сохранить книгу. Попробуйте ещё раз."
- [X] T042 [P] [US1] Write failing test `frontend/tests/unit/add-book-form-slice.test.ts` for BR-13 in `data-model.md`: initial state (empty title and author, status `want_to_read`, no errors); `fieldChanged` updates the value and clears only that field's error; `validationFailed` and `serverValidationFailed` set field errors and keep the draft; `saveSucceeded` resets the draft
- [X] T043 [P] [US1] Write failing test `frontend/tests/components/book-list.test.tsx` for `BookList`/`BookItem`: each book is a list item that shows the title, the author, and the status label as text (FR-019); a title such as `<script>alert(1)</script>` is shown as plain text (Constitution V)
- [X] T044 [P] [US1] Write failing test `frontend/tests/components/add-book-form.test.tsx`: fields have visible labels "Название", "Автор", "Статус" (the status defaults to "Хочу прочитать"); submitting empty fields sends no request and shows messages linked to each field with `aria-describedby` and `aria-invalid="true"` (FR-004, FR-018); a user can fill and submit the form with the keyboard only (Tab, typing, Enter) (FR-017); the save button is disabled while saving
- [X] T045 [P] [US1] Write failing test `frontend/tests/components/add-book-page.test.tsx` (`renderRoute('/books/new')`): a successful save navigates to `/` and shows the new book first with its title, author, and status (US1-1); a 500 response shows an error with `role="alert"`, stays on `/books/new`, and keeps the entered values (Edge Cases, FR-014); a `VALIDATION_ERROR` response shows the server message next to its field; two quick clicks on save send only one `POST`; the link "Назад к списку" goes to `/`

### Implementation for User Story 1

- [X] T046 [US1] Implement `backend/src/services/book-rules.ts`: using the message constants from `backend/src/errors/messages.ts`, `validateCreateBook(input)` returning `{ ok: true, value }` or `{ ok: false, details }` for `data-model.md` `Book.title`, `Book.author`, `Book.status` (BR-1 to BR-8); pure functions, no Mongoose import; make T035 pass
- [X] T047 [US1] Implement `createBook(input)` and `listBooks()` in `backend/src/services/book.service.ts` using `BookModel` only: `createBook` calls `validateCreateBook` and throws `AppError` on failure; `listBooks` sorts `{ createdAt: -1, _id: -1 }` (BR-9); both return `Book` DTOs (`toJSON()`); make T036 pass
- [X] T048 [US1] Implement `backend/src/routes/books.routes.ts` (`booksRouter`): `GET /books` → 200 `{ items }`; `POST /books` → 201 with `Location` header and the created book; HTTP only, calls the service, passes errors to `next`; mount it in `backend/src/routes/index.ts`; make T037 and T038 pass
- [X] T049 [P] [US1] Implement `frontend/src/lib/book-form.ts` (`validateBookForm`, `toCreateBookRequest`, same message texts as the backend) to make T040 pass
- [X] T050 [P] [US1] Implement `frontend/src/lib/api-errors.ts` (`toFormErrors`, narrowing `unknown` errors to `ErrorResponse` without `any`) to make T041 pass
- [X] T051 [US1] Implement `frontend/src/store/add-book-form-slice.ts` (`addBookFormSlice` with reducers `fieldChanged`, `validationFailed`, `serverValidationFailed`, `saveSucceeded`, and selectors) for the `data-model.md` Frontend state `addBookForm` fields (`title`, `author`, `status`, `fieldErrors`), using `lib/book-form.ts`; register the reducer in `frontend/src/store/store.ts`; make T042 pass
- [X] T052 [US1] Add endpoints to `frontend/src/store/books-api.ts`: `listBooks` query (`GET /books`, `providesTags: ['Book']`) and `createBook` mutation (`POST /books`, `invalidatesTags: ['Book']`), typed with `BookList`, `Book`, `CreateBookRequest` from `@reading-list/shared`; export `useListBooksQuery`, `useCreateBookMutation`
- [X] T053 [P] [US1] Implement `frontend/src/components/book-item.tsx` (`BookItem`: title, author, status label as text) and `frontend/src/components/book-list.tsx` (`BookList`: `<ul aria-label="Список книг">` of `BookItem`) to make T043 pass
- [X] T054 [US1] Implement `frontend/src/components/add-book-form.tsx` (`AddBookForm`): controlled inputs bound to the `addBookForm` slice with `useAppSelector`/`useAppDispatch`, `<label>` for every field, a native `<select>` for the status from `STATUS_OPTIONS`, error text with `id` linked by `aria-describedby`, `aria-invalid`, and a submit button disabled while `isSaving`; on submit it runs `validateBookForm` from `lib/book-form.ts` and calls `onSubmit` only with a valid request (the rules stay in `lib/`, not in the component body); make T044 pass
- [X] T055 [US1] Implement `frontend/src/pages/add-book-page.tsx` (`AddBookPage`): heading "Добавить книгу", link "Назад к списку"; on submit dispatch validation, and if valid call `createBook(...).unwrap()`; on success dispatch `saveSucceeded` and `navigate('/')`; on failure dispatch `serverValidationFailed` or show the general error with `role="alert"` and keep the draft; ignore submit while the mutation is pending (research R6)
- [X] T056 [US1] Implement `frontend/src/pages/book-list-page.tsx` (`BookListPage`): heading "Мой список книг", link "Добавить книгу" to `/books/new`, a loading message, a load error with `role="alert"`, and `BookList` from `useListBooksQuery()`; register `'/'` → `BookListPage` and `'/books/new'` → `AddBookPage` in `frontend/src/router.tsx`; make T045 pass

**Checkpoint**: User Story 1 works on its own. Run quickstart scenarios 2–6 and the first three
API smoke tests.

---

## Phase 4: User Story 2 - View the list and filter it by status (Priority: P2)

**Goal**: The list at `/` shows all books, newest first, with a filter "Все" / "Хочу прочитать"
/ "Читаю" / "Прочитано". The filter is kept in `?status=`, works with Back/Forward, and the page
shows separate messages for an empty list and for a filter with no matches.

**Independent Test**: with books in each of the three statuses saved, select each filter in
turn and confirm that only matching books are shown and that "Все" shows every book; reload and
use Back to confirm the filter is kept (quickstart scenarios 1 and 7–11).

### Tests for User Story 2 ⚠️ (write first, see them fail)

- [X] T057 [P] [US2] Add failing tests to `backend/tests/unit/book.service.test.ts` for BR-10: `listBooks({ status: 'reading' })` returns only `reading` books, still in BR-9 order; a status with no books returns `[]` (not an error); `listBooks({})` returns all books
- [X] T058 [P] [US2] Add failing tests to `backend/tests/api/books.list.test.ts`: `GET /api/books?status=reading` returns only `reading` books; `?status=read` with no matches → 200 `{ "items": [] }`; `?status=unknown` → 400 `VALIDATION_ERROR` with a `status` detail; `?status[$ne]=read` → 400; an unknown query parameter → 400
- [X] T059 [P] [US2] Extend `GET /api/books` in `frontend/tests/msw/handlers.ts` to filter by `?status=` and to count requests per status (for the FR-013 reload checks)
- [X] T060 [P] [US2] Add failing tests to `frontend/tests/unit/status.test.ts` for BR-11 `parseStatusFilter(value)`: `'read'` → `'read'`; `null`, `''`, `'unknown'`, `'Читаю'` → `null` (meaning "Все")
- [X] T061 [P] [US2] Write failing test `frontend/tests/unit/use-status-filter.test.tsx` (`renderHook` inside a memory router): reads `?status=`; an unknown value gives `null`; `setFilter('reading')` adds a new history entry (not replace) with `?status=reading`; `setFilter(null)` removes the parameter and keeps other parameters
- [X] T062 [P] [US2] Write failing test `frontend/tests/components/status-filter.test.tsx` for `StatusFilter`: a `<fieldset>` with legend "Фильтр по статусу" and four radio buttons "Все", "Хочу прочитать", "Читаю", "Прочитано"; the selected value is checked; arrow keys change the selection and call `onChange` (FR-017, FR-018)
- [X] T063 [P] [US2] Write failing test `frontend/tests/components/book-list-page.test.tsx` covering US2-1 to US2-7: selecting "Читаю" shows exactly the 2 `reading` books; "Все" shows all; a filter with no matches shows "Нет книг со статусом «Прочитано»." (not the empty-list message); an empty database shows "Список пуст." with a link "Добавить первую книгу" to `/books/new`; books are newest first; `renderRoute('/?status=reading')` starts with "Читаю" selected; after "Читаю" then "Прочитано", `router.navigate(-1)` selects "Читаю" again and `router.navigate(1)` selects "Прочитано" again (Back and Forward, FR-009a); `/?status=unknown` selects "Все" with no error; each filter change sends a new `GET` (FR-013)

### Implementation for User Story 2

- [X] T064 [US2] Change `listBooks(filter: { status?: BookStatus })` in `backend/src/services/book.service.ts` to add `{ status }` to the `BookModel.find` filter only when a status is given (value already validated by the contract; `data-model.md` `Book.status`); make T057 pass
- [X] T065 [US2] Update `GET /books` in `backend/src/routes/books.routes.ts` to read the validated `status` query value and pass it to `listBooks`; make T058 pass
- [X] T066 [P] [US2] Add `parseStatusFilter` to `frontend/src/lib/status.ts` (BR-11) to make T060 pass
- [X] T067 [US2] Implement `frontend/src/hooks/use-status-filter.ts` (`useStatusFilter` returning `[filter, setFilter]`, built on React Router `useSearchParams` and `parseStatusFilter`; new history entry on change; the filter is not stored in Redux) to make T061 pass
- [X] T068 [P] [US2] Implement `frontend/src/components/status-filter.tsx` (`StatusFilter` with props `value: BookStatus | null` and `onChange`; native radio inputs with labels) to make T062 pass
- [X] T069 [US2] Change `listBooks` in `frontend/src/store/books-api.ts` to take `BookStatus | undefined` and send `?status=` only when it is set; use `refetchOnMountOrArgChange: true` in the list query call (FR-013, research R6)
- [X] T070 [US2] Update `frontend/src/pages/book-list-page.tsx`: use `useStatusFilter`, render `StatusFilter`, call `useListBooksQuery(filter ?? undefined, { refetchOnMountOrArgChange: true })`; show "Список пуст." with the link "Добавить первую книгу" when there is no filter and no books; show "Нет книг со статусом «{label}»." when a filter is set and there are no books (both with `role="status"`, FR-010); make T063 pass

**Checkpoint**: User Stories 1 and 2 both work on their own. Run quickstart scenarios 1 and
7–11.

---

## Phase 5: User Story 3 - Change the status of a book (Priority: P3)

**Goal**: Each book in the list has a labeled status selector. Changing it saves the new status
on the server, then the list loads again. On failure the list keeps the last saved status and
shows an error.

**Independent Test**: for a saved book, change its status to each of the other two statuses and
confirm that the list shows the new status, the title and author do not change, and the change
remains after a reload (quickstart scenarios 12–14).

### Tests for User Story 3 ⚠️ (write first, see them fail)

- [X] T071 [P] [US3] Add failing tests to `backend/tests/unit/book.service.test.ts` for `updateBookStatus(id, status)`: the status changes and `title`, `author`, `createdAt` stay the same while `updatedAt` changes (FR-012); setting the current status writes nothing and returns the stored book with the same `updatedAt` (data-model.md "Status transitions"); two updates in a row keep the last one (FR-016); a valid id that does not exist throws `AppError` `BOOK_NOT_FOUND` (404) (BR-12); after a status change, `listBooks()` order is unchanged (BR-9)
- [X] T072 [P] [US3] Write failing test `backend/tests/api/books.update.test.ts` (Supertest, `test-db.ts`, response validation on): `PATCH /api/books/{id}` with `{ "status": "reading" }` → 200 with the updated `Book`; the same status again → 200; `000000000000000000000000` → 404 `{ code: 'BOOK_NOT_FOUND', message: MSG_BOOK_NOT_FOUND }`; id `abc` → 400; status `"done"` or missing → 400; an extra field such as `title` → 400 (title cannot be changed here)
- [X] T073 [P] [US3] Add MSW handlers to `frontend/tests/msw/handlers.ts` for `PATCH /api/books/:id` (updates the in-memory store; 404 for an unknown id) and a helper `patchFailsWith(status)` that answers with an error and does not change the store
- [X] T074 [P] [US3] Write failing test `frontend/tests/components/book-item.test.tsx` for the status selector in `BookItem`: a `<select>` with the accessible name "Статус книги «{title}»" and the current status selected; reaching it with `user.tab()` and changing it with `user.selectOptions()` (user-event does not change a native select from arrow keys in jsdom; real arrow keys are checked manually) sends one `PATCH` and, after the server confirms and the list loads again, shows the new status; while the request is pending the selector is disabled and still shows the saved status (no optimistic update); on a 500 response or a network error the item shows "Не удалось изменить статус. Попробуйте ещё раз." with `role="alert"` linked to the selector by `aria-describedby`, and the selector shows the last saved status (US3-4, FR-014)
- [X] T075 [P] [US3] Add failing tests to `frontend/tests/components/book-list-page.test.tsx`: changing a book from "Хочу прочитать" to "Читаю" keeps its title, author, and position (US3-1, FR-012); with `/?status=reading`, changing a book to "Прочитано" removes it from the view, and selecting "Прочитано" shows it (US3-2)

### Implementation for User Story 3

- [X] T076 [US3] Implement `updateBookStatus(id, status)` in `backend/src/services/book.service.ts`: one atomic `BookModel.findOneAndUpdate({ _id: id, status: mongoose.trusted({ $ne: status }) }, { status }, { new: true, runValidators: true })` (no read-then-write, so a parallel change cannot be lost; `trusted` wraps only the operator because `sanitizeFilter` is on); if it returns `null`, `BookModel.findById(id)` tells "same status, return it unchanged" from "not found"; no version check (research R9; `data-model.md` `Book.status`, `Book.updatedAt`); throw `AppError('BOOK_NOT_FOUND', 404, MSG_BOOK_NOT_FOUND)` when the book does not exist; make T071 pass
- [X] T077 [US3] Add `PATCH /books/:id` to `backend/src/routes/books.routes.ts`: pass the validated `id` and `status` to `updateBookStatus`, respond 200 with the book; make T072 pass
- [X] T078 [US3] Add the `updateBookStatus` mutation to `frontend/src/store/books-api.ts` (`PATCH /books/{id}` with `UpdateBookStatusRequest`, `invalidatesTags: ['Book']`, no `onQueryStarted` optimistic update) and export `useUpdateBookStatusMutation`
- [X] T079 [US3] Add the status selector to `frontend/src/components/book-item.tsx`: a labeled native `<select>` from `STATUS_OPTIONS` whose value is always the saved `book.status`; on change call the mutation; disable it while pending; show the error message with `role="alert"` and `aria-describedby` on failure; status is still shown as text (FR-019); make T074 and T075 pass

**Checkpoint**: All three user stories work on their own. Run quickstart scenarios 12–14.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Checks across all stories, success criteria, and documentation.

- [X] T080 [P] Write `frontend/tests/components/keyboard-flow.test.tsx` (SC-006, FR-017): using only the keyboard (`user.tab`, `user.keyboard`; for the native status `<select>`, reach it with `user.tab` and change it with `user.selectOptions`, because arrow keys on a select do not work in jsdom), start at `/`, open "Добавить книгу", add a book, return to the list, select the filter "Хочу прочитать", and change the new book's status to "Читаю"; assert every control reached has an accessible name (FR-018)
- [X] T081 [P] Write `backend/tests/api/books.performance.test.ts` (SC-003): insert 500 books with `BookModel.insertMany` across the three statuses, then assert that `GET /api/books?status=reading` responds with the correct items in under 1000 ms
- [X] T082 [P] Write `frontend/tests/components/book-list-page.performance.test.tsx` (SC-003, the time until the list is shown): seed the MSW store with 500 books across the three statuses, `renderRoute('/')`, wait for the list, then select "Читаю" and assert that exactly the `reading` books are shown within 1000 ms of the selection (measured with `performance.now()`). jsdom is slower than a real browser, so passing here is a safe upper bound
- [X] T083 [P] Write root `README.md`: prerequisites, setup, `npm test` / `npm run typecheck` / `npm run lint` / `npm run dev`, and links to `specs/001-book-reading-list/quickstart.md` and `packages/shared/openapi.yaml`
- [X] T084 Confirm that `packages/shared/openapi.yaml` still matches `specs/001-book-reading-list/contracts/openapi.yaml` (or that any difference is intended and listed in the pull request), regenerate `packages/shared/src/api-types.ts`, and confirm `git diff --exit-code packages/shared/src/api-types.ts` is clean
- [X] T085 Run `npm test`, `npm run typecheck`, `npm run lint`, and `npx prettier --check .` from the repository root; fix every failure (merge gates 1–4)
- [X] T086 Run every manual scenario (1–15) and the API smoke tests in `specs/001-book-reading-list/quickstart.md` against `npm run dev` with Docker MongoDB, and record the result of each scenario in the pull request description

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies; start immediately. T010 depends on T001–T009.
- **Foundational (Phase 2)**: depends on Setup. BLOCKS all user stories.
- **User Story 1 (Phase 3)**: depends on Foundational.
- **User Story 2 (Phase 4)**: depends on Foundational. It changes files that US1 creates
  (`book.service.ts`, `books.routes.ts`, `books-api.ts`, `book-list-page.tsx`), so build it after
  US1 or on top of the US1 branch.
- **User Story 3 (Phase 5)**: depends on Foundational and on the US1 list (`book-item.tsx`,
  `book-list-page.tsx`). T075 also needs the US2 filter. The backend part (T071, T072, T076,
  T077) can start right after Foundational.
- **Polish (Phase 6)**: depends on all three stories.

### User Story Dependencies

- **US1 (P1)**: no dependency on other stories. This is the MVP.
- **US2 (P2)**: extends the US1 list. Its backend tasks (T057, T058, T064, T065) only need
  `listBooks` from T047.
- **US3 (P3)**: extends the US1 list item; T075 uses the US2 filter.

### Within Each User Story

- Test tasks first; each must fail for the right reason before its implementation task.
- Backend: rules → service → routes.
- Frontend: `lib/` → slice → `books-api` endpoints → components → pages.
- Finish the story and pass its checkpoint before moving to the next priority.

### Key task-level dependencies

- T014 → every task that imports `@reading-list/shared`.
- T017 → T018; T026 → T027.
- T019 (test DB helper) → T020, T036, T037, T038, T071, T072, T081.
- T021 (`BookModel`) → T047, T064, T076.
- T025 (`createApp`) → all API tests.
- T031, T032, T034 → all frontend component tests.
- T046 → T047 → T048; T064 → T065; T076 → T077.
- T049, T050 → T051 → T054 → T055; T052 → T055, T056.
- T066 → T067 → T070; T068 → T070; T069 → T070.
- T078 → T079.

### Parallel Opportunities

- Setup: T002–T009 and T011 in parallel.
- Foundational: T013, T015, T017, T020, T022, T024, T026, T028, T033 (tests) in parallel once their helpers
  exist; backend and frontend foundation tracks can run in parallel.
- US1: all test tasks T035–T045 in parallel; then backend (T046–T048) and frontend
  (T049–T056) tracks in parallel; T049, T050, T053 in parallel.
- US2: tests T057–T063 in parallel; T066 and T068 in parallel; backend T064–T065 in parallel
  with the frontend tasks.
- US3: tests T071–T075 in parallel; backend T076–T077 in parallel with frontend T078–T079.
- Polish: T080, T081, T082, T083 in parallel.

---

## Parallel Example: User Story 1

```bash
# Write all US1 tests together (each in its own file):
Task: "Failing test backend/tests/unit/book-rules.test.ts (BR-1..BR-8)"
Task: "Failing test backend/tests/unit/book.service.test.ts (createBook, listBooks)"
Task: "Failing test backend/tests/api/books.create.test.ts"
Task: "Failing test backend/tests/api/books.list.test.ts"
Task: "Failing test frontend/tests/unit/book-form.test.ts"
Task: "Failing test frontend/tests/unit/api-errors.test.ts"
Task: "Failing test frontend/tests/unit/add-book-form-slice.test.ts"
Task: "Failing test frontend/tests/components/add-book-form.test.tsx"

# Then two tracks in parallel:
Backend:  T046 book-rules.ts → T047 book.service.ts → T048 books.routes.ts
Frontend: T049 book-form.ts + T050 api-errors.ts + T053 book-item/book-list → T051 slice → T052 books-api → T054 form → T055 add page → T056 list page
```

## Parallel Example: User Story 2

```bash
Task: "Failing tests in backend/tests/unit/book.service.test.ts (BR-10)"
Task: "Failing tests in backend/tests/api/books.list.test.ts (?status=)"
Task: "Failing tests in frontend/tests/unit/status.test.ts (BR-11)"
Task: "Failing test frontend/tests/unit/use-status-filter.test.tsx"
Task: "Failing test frontend/tests/components/status-filter.test.tsx"
```

## Parallel Example: User Story 3

```bash
Task: "Failing tests in backend/tests/unit/book.service.test.ts (updateBookStatus)"
Task: "Failing test backend/tests/api/books.update.test.ts"
Task: "Failing test frontend/tests/components/book-item.test.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational (blocks all stories).
3. Complete Phase 3: User Story 1.
4. **STOP and VALIDATE**: run quickstart scenarios 2–6; all merge gates pass.
5. Open the pull request for the MVP.

### Incremental Delivery

1. Setup + Foundational → foundation ready (one pull request, or two if it exceeds about 400
   changed lines without generated files, Constitution IV).
2. User Story 1 → test on its own → merge (MVP).
3. User Story 2 → test on its own → merge.
4. User Story 3 → test on its own → merge.
5. Polish → merge.

### Parallel Team Strategy

1. The team completes Setup + Foundational together.
2. Then:
   - Developer A: US1 backend, then US2 backend, then US3 backend.
   - Developer B: US1 frontend, then US2 frontend.
   - Developer C: US3 backend tests and implementation (T071, T072, T076, T077) early, then US3
     frontend after US1 frontend is merged.

---

## Notes

- [P] tasks touch different files and have no dependency on an unfinished task.
- The [Story] label maps each task to a user story for traceability.
- Commit after each task or small group, using Conventional Commits (for example,
  `test(backend): add failing tests for book rules`, `feat(frontend): add status filter`).
- Business rules live only in `backend/src/services/`, `frontend/src/lib/`,
  `frontend/src/hooks/`, and slice reducers; never in route handlers, schemas, or component
  bodies (Constitution I, VI).
- Routes never import models (lint rule from T003).

---

## Phase 7: Convergence

- [ ] T087 Link the general save error on the add-book page ("Не удалось сохранить книгу. Попробуйте ещё раз.", `role="alert"` in `frontend/src/pages/add-book-page.tsx`) to the save action with `aria-describedby` on the form or the "Сохранить" button, starting with a failing assertion in `frontend/tests/components/add-book-page.test.tsx` per FR-018 (partial)
- [ ] T088 Record a requirement in `spec.md` (through `/speckit-clarify`) for the list loading state ("Загрузка…") and the load-failure message ("Не удалось загрузить список. Попробуйте обновить страницу.") shown by `frontend/src/pages/book-list-page.tsx`, or justify removing them, per FR-007 and FR-013 (unrequested)
