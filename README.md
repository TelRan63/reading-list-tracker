# Reading List Tracker

One shared reading list without sign-in. You can add a book (title, author, and status), see all
books newest first, filter the list by status, and change a book's status. The user interface is in
Russian.

The repository is an npm-workspaces monorepo:

| Package           | Contents                                                                        |
| ----------------- | ------------------------------------------------------------------------------- |
| `packages/shared` | The OpenAPI contract (`openapi.yaml`) and the API types generated from it       |
| `backend`         | REST API: Express 5, Mongoose 8, MongoDB                                        |
| `frontend`        | Single-page app: React 19, React Router 7, Redux Toolkit with RTK Query, Vite 7 |

## Prerequisites

- Node.js 24 LTS and npm (`node --version`, `npm --version`). The version is in `.nvmrc`.
- Docker with Compose, for the local MongoDB only. Tests do not need Docker.

## Setup

```bash
npm install                  # installs all workspaces and the commit-message hook
cp .env.example .env         # MONGODB_URI and PORT for the backend
docker compose up -d mongo   # starts MongoDB 8 on localhost:27017
npm run generate             # generates API types from packages/shared/openapi.yaml
```

## Commands

| Command             | What it does                                                                        |
| ------------------- | ----------------------------------------------------------------------------------- |
| `npm run dev`       | Starts the backend (http://localhost:3000) and the frontend (http://localhost:5173) |
| `npm test`          | Runs the unit, API, and component tests (in-memory MongoDB, no Docker needed)       |
| `npm run typecheck` | Runs `tsc --noEmit` in every package                                                |
| `npm run lint`      | Runs ESLint                                                                         |
| `npm run format`    | Formats the code with Prettier                                                      |
| `npm run generate`  | Generates API types again after a change to the contract                            |

`npm test`, `npm run typecheck`, and `npm run lint` must all pass before a pull request is merged.
CI runs them, plus a commit-message check, on every pull request.

## How to work in this repository

- The project rules are in [`.specify/memory/constitution.md`](.specify/memory/constitution.md).
  In short: write a failing test first, use strict TypeScript without `any`, define every endpoint
  in the OpenAPI contract before you build it, and access data only through Mongoose models.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), for example
  `feat: add a status filter`. A Git hook checks each message.
- To reset the local database, run `docker compose down -v && docker compose up -d mongo`.

## Documentation

- Feature specification, plan, and tasks: [`specs/001-book-reading-list/`](specs/001-book-reading-list/)
- Manual checks and API examples: [`specs/001-book-reading-list/quickstart.md`](specs/001-book-reading-list/quickstart.md)
- API contract: [`packages/shared/openapi.yaml`](packages/shared/openapi.yaml)
