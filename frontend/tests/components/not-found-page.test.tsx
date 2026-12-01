import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderRoute } from '../render-with-providers.tsx';

describe('NotFoundPage', () => {
  it('shows a "not found" heading and a link back to the list for an unknown address', async () => {
    renderRoute('/unknown-page');

    expect(await screen.findByRole('heading', { name: 'Страница не найдена' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'К списку книг' })).toHaveAttribute('href', '/');
  });
});
