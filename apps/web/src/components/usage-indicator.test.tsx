// @vitest-environment jsdom

import type { UsageState } from '@/hooks/use-usage';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { UsageIndicator } from './usage-indicator';

function createReadyState(usedCharacters: number, limitCharacters = 500000): UsageState {
  return {
    status: 'ready',
    data: {
      usedCharacters,
      limitCharacters,
      remainingCharacters: Math.max(0, limitCharacters - usedCharacters),
    },
  };
}

function renderIndicator(state: UsageState) {
  const onRetry = vi.fn();

  const view = render(<UsageIndicator state={state} onRetry={onRetry} />);

  return {
    ...view,
    onRetry,
  };
}

describe('UsageIndicator', () => {
  it('renders the indicator title and description', () => {
    renderIndicator({ status: 'loading' });

    expect(screen.getByText('Translation quota usage')).toBeInTheDocument();

    expect(
      screen.getByText('Track the number of characters available for translation.'),
    ).toBeInTheDocument();
  });

  it('renders the loading state', () => {
    renderIndicator({ status: 'loading' });

    expect(screen.getByRole('status')).toHaveTextContent('Checking quota usage…');

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('renders the offline state', () => {
    renderIndicator({ status: 'offline' });

    expect(screen.getByText('Quota unavailable offline')).toBeInTheDocument();

    expect(
      screen.getByText('Connect to the internet to check your updated quota usage.'),
    ).toBeInTheDocument();

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('renders the error state with the provided message', () => {
    renderIndicator({
      status: 'error',
      message: 'Connection failed',
    });

    expect(screen.getByText('Could not check the quota')).toBeInTheDocument();

    expect(screen.getByText('Connection failed')).toBeInTheDocument();
  });

  it('calls onRetry when the retry button is clicked', async () => {
    const user = userEvent.setup();

    const { onRetry } = renderIndicator({
      status: 'error',
      message: 'Request failed',
    });

    await user.click(
      screen.getByRole('button', {
        name: 'Try again',
      }),
    );

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders used, total and remaining characters', () => {
    renderIndicator(createReadyState(100000));

    expect(screen.getByText('100,000 of 500,000')).toBeInTheDocument();

    expect(screen.getByText('400,000 characters remaining')).toBeInTheDocument();

    expect(screen.getByText('20%')).toBeInTheDocument();
  });

  it('renders an accessible progress bar', () => {
    renderIndicator(createReadyState(250000));

    const progress = screen.getByRole('progressbar', {
      name: 'Translation quota usage',
    });

    expect(progress).toHaveAttribute('aria-valuenow', '50');
    expect(progress).toHaveAttribute('aria-valuemin', '0');
    expect(progress).toHaveAttribute('aria-valuemax', '100');
  });

  it('formats decimal percentages using US English', () => {
    renderIndicator(createReadyState(125500));

    expect(screen.getByText('25.1%')).toBeInTheDocument();
  });

  it('does not render warnings below the warning threshold', () => {
    renderIndicator(createReadyState(395000));

    expect(screen.queryByText('Watch your usage')).not.toBeInTheDocument();

    expect(screen.queryByText('Quota nearly exhausted')).not.toBeInTheDocument();

    expect(screen.queryByText('Quota exhausted')).not.toBeInTheDocument();
  });

  it('renders a warning when usage reaches 80 percent', () => {
    renderIndicator(createReadyState(400000));

    expect(screen.getByText('Watch your usage')).toBeInTheDocument();
    expect(screen.getByText('You are approaching the quota limit.')).toBeInTheDocument();
  });

  it('keeps the warning below the critical threshold', () => {
    renderIndicator(createReadyState(470000));

    expect(screen.getByText('Watch your usage')).toBeInTheDocument();

    expect(screen.queryByText('Quota nearly exhausted')).not.toBeInTheDocument();
  });

  it('renders a critical warning when usage reaches 95 percent', () => {
    renderIndicator(createReadyState(475000));

    expect(screen.getByText('Quota nearly exhausted')).toBeInTheDocument();

    expect(
      screen.getByText('Only a few characters remain available for translation.'),
    ).toBeInTheDocument();

    expect(screen.queryByText('Watch your usage')).not.toBeInTheDocument();
  });

  it('renders the exhausted quota message at 100 percent', () => {
    renderIndicator(createReadyState(500000));

    expect(screen.getByText('Quota exhausted')).toBeInTheDocument();

    expect(screen.getByText('The character limit has been reached.')).toBeInTheDocument();

    expect(screen.getByText('0 characters remaining')).toBeInTheDocument();
  });

  it('limits the progress value to 100 percent', () => {
    renderIndicator(createReadyState(550000));

    expect(screen.getByText('100%')).toBeInTheDocument();

    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');

    expect(screen.getByText('Quota exhausted')).toBeInTheDocument();
  });

  it('renders zero percent when no characters have been used', () => {
    renderIndicator(createReadyState(0));

    expect(screen.getByText('0%')).toBeInTheDocument();

    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });

  it('updates the displayed content when the state changes', () => {
    const { rerender, onRetry } = renderIndicator({
      status: 'loading',
    });

    expect(screen.getByText('Checking quota usage…')).toBeInTheDocument();

    rerender(<UsageIndicator state={createReadyState(100000)} onRetry={onRetry} />);

    expect(screen.queryByText('Checking quota usage…')).not.toBeInTheDocument();

    expect(screen.getByText('20%')).toBeInTheDocument();
  });
});
