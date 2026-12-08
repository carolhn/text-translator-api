// @vitest-environment jsdom

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './error-boundary';

function BrokenComponent(): never {
  throw new Error('Unexpected component error');
}

describe('ErrorBoundary', () => {
  it('renders children when no error occurs', () => {
    render(
      <ErrorBoundary>
        <p>Text Translator</p>
      </ErrorBoundary>,
    );

    expect(screen.getByText('Text Translator')).toBeInTheDocument();
  });

  it('renders a fallback when a child component fails', () => {
    render(
      <ErrorBoundary>
        <BrokenComponent />
      </ErrorBoundary>,
      {
        onCaughtError: vi.fn(),
      },
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('allows the user to retry rendering the application', async () => {
    const user = userEvent.setup();

    const { rerender } = render(
      <ErrorBoundary>
        <BrokenComponent />
      </ErrorBoundary>,
      {
        onCaughtError: vi.fn(),
      },
    );

    rerender(
      <ErrorBoundary>
        <p>Text Translator</p>
      </ErrorBoundary>,
    );

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.getByText('Text Translator')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
