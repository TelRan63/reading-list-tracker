import type { BookStatus } from '@reading-list/shared';
import { statusLabel } from '../lib/status.ts';

interface StatusStampProps {
  status: BookStatus;
  /** True when the status has just changed: the stamp is "pressed" once (motion answers an action). */
  fresh?: boolean;
  /** Hidden from screen readers when the same status is already announced nearby. */
  decorative?: boolean;
}

/**
 * The status as a library stamp. Each status differs in shape and fill, not only in color, and
 * always shows its text (FR-019).
 */
export function StatusStamp({ status, fresh = false, decorative = false }: StatusStampProps) {
  return (
    <span
      className={fresh ? 'stamp stamp--fresh' : 'stamp'}
      data-status={status}
      aria-hidden={decorative || undefined}
    >
      {statusLabel(status)}
    </span>
  );
}
