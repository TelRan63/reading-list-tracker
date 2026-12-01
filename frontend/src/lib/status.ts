// Russian labels for the reading statuses. The codes come from the contract (packages/shared);
// the labels live only here (data-model.md "Value set: Reading Status").
import { BOOK_STATUSES, type BookStatus } from '@reading-list/shared';

export const STATUS_LABELS: Readonly<Record<BookStatus, string>> = {
  want_to_read: 'Хочу прочитать',
  reading: 'Читаю',
  read: 'Прочитано',
};

export interface StatusOption {
  value: BookStatus;
  label: string;
}

export const STATUS_OPTIONS: readonly StatusOption[] = BOOK_STATUSES.map((value) => ({
  value,
  label: STATUS_LABELS[value],
}));

export function statusLabel(status: BookStatus): string {
  return STATUS_LABELS[status];
}

/**
 * BR-11: reads the filter from the page address. A known status code is the filter; a missing,
 * empty, or unknown value means "Все" (null) and is not an error (FR-009a).
 */
export function parseStatusFilter(value: string | null): BookStatus | null {
  return (BOOK_STATUSES as readonly string[]).includes(value ?? '') ? (value as BookStatus) : null;
}
