import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { BOOK_STATUSES } from '../src/index.ts';

interface ContractWithStatus {
  components: { schemas: { BookStatus: { enum: string[] } } };
}

function readContractStatuses(): string[] {
  const path = fileURLToPath(new URL('../openapi.yaml', import.meta.url));
  const contract = parse(readFileSync(path, 'utf8')) as ContractWithStatus;
  return contract.components.schemas.BookStatus.enum;
}

describe('BOOK_STATUSES', () => {
  it('lists the three reading statuses in the order from data-model.md', () => {
    expect(BOOK_STATUSES).toEqual(['want_to_read', 'reading', 'read']);
  });

  it('matches the BookStatus enum in the OpenAPI contract', () => {
    expect([...BOOK_STATUSES]).toEqual(readContractStatuses());
  });
});
