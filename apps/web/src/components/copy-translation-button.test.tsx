// @vitest-environment jsdom

import { CopyTranslationButton } from '@/components/copy-translation-button';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

describe('CopyTranslationButton', () => {
  it('renders an accessible copy button', () => {
    render(<CopyTranslationButton text="Olá mundo" />);

    expect(screen.getByRole('button', { name: 'Copy translation' })).toBeEnabled();
  });

  it('copies the translated text to the clipboard', async () => {
    const user = userEvent.setup();

    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);

    render(<CopyTranslationButton text="Olá mundo" />);

    await user.click(screen.getByRole('button', { name: 'Copy translation' }));

    expect(writeText).toHaveBeenCalledOnce();
    expect(writeText).toHaveBeenCalledWith('Olá mundo');
  });

  it('displays success feedback after copying', async () => {
    const user = userEvent.setup();

    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);

    render(<CopyTranslationButton text="Olá mundo" />);

    await user.click(screen.getByRole('button', { name: 'Copy translation' }));

    expect(await screen.findByRole('button', { name: 'Copied!' })).toBeInTheDocument();

    expect(screen.getByRole('status')).toHaveTextContent('Translation copied to clipboard.');
  });

  it('handles clipboard failures', async () => {
    const user = userEvent.setup();

    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(
      new Error('Clipboard unavailable'),
    );

    render(<CopyTranslationButton text="Olá mundo" />);

    await user.click(screen.getByRole('button', { name: 'Copy translation' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not copy the translation. Please try again.',
    );

    expect(screen.getByRole('button', { name: 'Copy translation' })).toBeEnabled();
  });

  it('allows retrying after a clipboard failure', async () => {
    const user = userEvent.setup();

    const writeText = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockRejectedValueOnce(new Error('Clipboard unavailable'))
      .mockResolvedValueOnce(undefined);

    render(<CopyTranslationButton text="Olá mundo" />);

    await user.click(screen.getByRole('button', { name: 'Copy translation' }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Copy translation' }));

    expect(await screen.findByRole('button', { name: 'Copied!' })).toBeInTheDocument();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(writeText).toHaveBeenCalledTimes(2);
  });

  it('disables the button while copying', async () => {
    const user = userEvent.setup();

    let resolveCopy!: () => void;

    const pendingCopy = new Promise<void>((resolve) => {
      resolveCopy = resolve;
    });

    vi.spyOn(navigator.clipboard, 'writeText').mockReturnValue(pendingCopy);

    render(<CopyTranslationButton text="Olá mundo" />);

    await user.click(screen.getByRole('button', { name: 'Copy translation' }));

    expect(screen.getByRole('button', { name: 'Copy translation' })).toBeDisabled();

    resolveCopy();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Copied!' })).toBeEnabled();
    });
  });
});
