import { describe, expect, it } from 'vitest';
import {
  parseStatusFilter,
  STATUS_LABELS,
  STATUS_OPTIONS,
  statusLabel,
} from '../../src/lib/status.ts';

describe('status labels (data-model.md "Value set: Reading Status")', () => {
  it('maps every status code to its Russian label', () => {
    expect(STATUS_LABELS).toEqual({
      want_to_read: 'Хочу прочитать',
      reading: 'Читаю',
      read: 'Прочитано',
    });
  });

  it('returns the label for a code', () => {
    expect(statusLabel('reading')).toBe('Читаю');
  });

  it('lists the options in display order', () => {
    expect(STATUS_OPTIONS).toEqual([
      { value: 'want_to_read', label: 'Хочу прочитать' },
      { value: 'reading', label: 'Читаю' },
      { value: 'read', label: 'Прочитано' },
    ]);
  });
});

describe('parseStatusFilter (BR-11)', () => {
  it.each(['want_to_read', 'reading', 'read'] as const)('accepts %s', (value) => {
    expect(parseStatusFilter(value)).toBe(value);
  });

  it.each([null, '', 'unknown', 'Читаю', 'READ'])('treats %j as "Все" (null)', (value) => {
    expect(parseStatusFilter(value)).toBeNull();
  });
});
