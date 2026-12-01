import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { StatusFilter } from '../../src/components/status-filter.tsx';

describe('StatusFilter', () => {
  it('is a labeled group of four radio buttons (FR-018)', () => {
    render(<StatusFilter value={null} onChange={vi.fn()} />);

    const group = screen.getByRole('group', { name: 'Фильтр по статусу' });
    expect(group).toBeInTheDocument();
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(4);
    ['Все', 'Хочу прочитать', 'Читаю', 'Прочитано'].forEach((name, index) => {
      expect(radios[index]).toHaveAccessibleName(name);
    });
  });

  it('checks the selected value; null means "Все"', () => {
    const { rerender } = render(<StatusFilter value={null} onChange={vi.fn()} />);
    expect(screen.getByRole('radio', { name: 'Все' })).toBeChecked();

    rerender(<StatusFilter value="reading" onChange={vi.fn()} />);
    expect(screen.getByRole('radio', { name: 'Читаю' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Все' })).not.toBeChecked();
  });

  it('calls onChange with the status, or null for "Все"', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<StatusFilter value="read" onChange={onChange} />);

    await user.click(screen.getByRole('radio', { name: 'Хочу прочитать' }));
    await user.click(screen.getByRole('radio', { name: 'Все' }));

    expect(onChange.mock.calls).toEqual([['want_to_read'], [null]]);
  });

  it('can be changed with the arrow keys (FR-017)', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<StatusFilter value={null} onChange={onChange} />);

    await user.tab();
    expect(screen.getByRole('radio', { name: 'Все' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');

    expect(onChange).toHaveBeenLastCalledWith('want_to_read');
  });
});
