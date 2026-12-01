import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router';
import { describe, expect, it } from 'vitest';
import { useStatusFilter } from '../../src/hooks/use-status-filter.ts';

function renderAt(path: string) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
  );
  return renderHook(
    () => {
      const [filter, setFilter] = useStatusFilter();
      return { filter, setFilter, location: useLocation(), navigate: useNavigate() };
    },
    { wrapper },
  );
}

describe('useStatusFilter (FR-009a)', () => {
  it('reads the filter from ?status=', () => {
    expect(renderAt('/?status=reading').result.current.filter).toBe('reading');
  });

  it('gives null ("Все") when there is no filter or an unknown value', () => {
    expect(renderAt('/').result.current.filter).toBeNull();
    expect(renderAt('/?status=unknown').result.current.filter).toBeNull();
  });

  it('writes the filter as a new history entry, so Back returns to the previous filter', async () => {
    const { result } = renderAt('/?status=reading');

    act(() => result.current.setFilter('read'));
    expect(result.current.location.search).toBe('?status=read');
    expect(result.current.filter).toBe('read');

    await act(async () => {
      await result.current.navigate(-1);
    });
    expect(result.current.filter).toBe('reading');
  });

  it('removes the parameter for "Все" and keeps other parameters', () => {
    const { result } = renderAt('/?x=1&status=read');

    act(() => result.current.setFilter(null));

    expect(result.current.location.search).toBe('?x=1');
    expect(result.current.filter).toBeNull();
  });
});
