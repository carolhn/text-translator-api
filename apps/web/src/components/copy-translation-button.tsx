import { Button } from '@/components/ui/button';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

type CopyTranslationButtonProps = {
  text: string;
};

type CopyStatus = 'idle' | 'copying' | 'copied' | 'error';

export function CopyTranslationButton({ text }: CopyTranslationButtonProps) {
  const [status, setStatus] = useState<CopyStatus>('idle');

  const isCopied = status === 'copied';
  const isCopying = status === 'copying';

  async function handleCopy() {
    setStatus('copying');

    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
    } catch {
      setStatus('error');
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleCopy}
        disabled={isCopying}
        aria-label={isCopied ? 'Copied!' : 'Copy translation'}
      >
        {isCopied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}

        {isCopied ? 'Copied!' : isCopying ? 'Copying…' : 'Copy'}
      </Button>

      <span role="status" className="sr-only">
        {isCopied ? 'Translation copied to clipboard.' : ''}
      </span>

      {status === 'error' && (
        <p role="alert" className="text-xs text-destructive">
          Could not copy the translation. Please try again.
        </p>
      )}
    </div>
  );
}
