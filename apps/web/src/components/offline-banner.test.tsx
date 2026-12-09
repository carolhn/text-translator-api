// @vitest-environment jsdom

import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OfflineBanner } from './offline-banner';

describe('OfflineBanner', () => {
  it('renders an accessible offline status', () => {
    render(<OfflineBanner />);

    const banner = screen.getByRole('status');

    expect(banner).toBeInTheDocument();

    expect(within(banner).getByText('You are offline')).toBeInTheDocument();
  });

  it('informs users that new translations are unavailable', () => {
    render(<OfflineBanner />);

    expect(screen.getByText(/New translations are temporarily unavailable/)).toBeInTheDocument();
  });

  it('informs users that translation history remains available', () => {
    render(<OfflineBanner />);

    expect(screen.getByText(/You can still view and reuse your history/)).toBeInTheDocument();
  });
});
