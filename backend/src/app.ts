// Builds the Express app: JSON parsing, contract validation, API routes, and the error format.
import express, { type Express } from 'express';
import * as OpenApiValidator from 'express-openapi-validator';
import { fileURLToPath } from 'node:url';
import { errorHandler } from './errors/error-handler.ts';
import { apiRouter } from './routes/index.ts';

/** The living API contract (research R3): the single source for request validation. */
const API_SPEC_PATH = fileURLToPath(new URL('../../packages/shared/openapi.yaml', import.meta.url));

export function createApp(): Express {
  const app = express();

  app.use(express.json());
  app.use(
    OpenApiValidator.middleware({
      apiSpec: API_SPEC_PATH,
      // Only routes under /api are described by the contract.
      ignorePaths: (path: string) => !path.startsWith('/api'),
      // Collect only the first error per request: collecting all errors is not safe in
      // production (see the express-openapi-validator documentation for allErrors).
      validateRequests: { allowUnknownQueryParameters: false },
      // Merge gate 4: in tests, every response is checked against the contract.
      validateResponses: process.env.NODE_ENV === 'test',
    }),
  );
  app.use('/api', apiRouter);
  app.use(errorHandler);

  return app;
}
