import type { BookStatus } from '@reading-list/shared';
import { useId } from 'react';
import { STATUS_OPTIONS } from '../lib/status.ts';

interface StatusFilterProps {
  /** The selected status, or null for "Все". */
  value: BookStatus | null;
  onChange: (next: BookStatus | null) => void;
}

const OPTIONS: readonly { value: BookStatus | null; label: string }[] = [
  { value: null, label: 'Все' },
  ...STATUS_OPTIONS,
];

/** Native radio buttons: the browser gives Tab and arrow-key support (FR-017). */
export function StatusFilter({ value, onChange }: StatusFilterProps) {
  const name = useId();

  return (
    <fieldset className="status-filter">
      <legend>Фильтр по статусу</legend>
      {OPTIONS.map((option) => (
        <label key={option.value ?? 'all'} className="status-filter__option">
          <input
            type="radio"
            name={name}
            value={option.value ?? 'all'}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          <span className="status-filter__stamp" data-status={option.value ?? 'all'}>
            {option.label}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
