// The status filter lives only in the page address (?status=), not in Redux, so a reload, a
// shared link, and the Back/Forward buttons all show the same filter (FR-009a, research R5).
import type { BookStatus } from '@reading-list/shared';
import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { parseStatusFilter } from '../lib/status.ts';

const PARAM = 'status';

export function useStatusFilter(): [BookStatus | null, (next: BookStatus | null) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = parseStatusFilter(searchParams.get(PARAM));

  const setFilter = useCallback(
    (next: BookStatus | null) => {
      // A new history entry (not replace), so Back returns to the previous filter.
      setSearchParams((current) => {
        const params = new URLSearchParams(current);
        if (next === null) params.delete(PARAM);
        else params.set(PARAM, next);
        return params;
      });
    },
    [setSearchParams],
  );

  return [filter, setFilter];
}
