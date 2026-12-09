import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import type { TranslationHistoryEntry } from '@/types/translation-history';
import { History, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';

type TranslationHistoryProps = {
  entries: TranslationHistoryEntry[];
  loading: boolean;
  error: string | null;
  disabled?: boolean;
  onReuse: (entry: TranslationHistoryEntry) => void;
  onRemove: (id: string) => Promise<void>;
  onClear: () => Promise<void>;
  onRetry: () => Promise<void>;
};

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
});

const languageNames = new Intl.DisplayNames(['pt-BR'], {
  type: 'language',
});

function languageLabel(code: string): string {
  try {
    return languageNames.of(code) ?? code;
  } catch {
    return code;
  }
}

export function TranslationHistory({
  entries,
  loading,
  error,
  disabled,
  onReuse,
  onRemove,
  onClear,
  onRetry,
}: TranslationHistoryProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  function handleReuse(entry: TranslationHistoryEntry) {
    onReuse(entry);
    setOpen(false);
  }

  async function handleRemove(id: string) {
    setBusy(true);

    try {
      await onRemove(id);
    } finally {
      setBusy(false);
    }
  }

  async function handleClear() {
    setBusy(true);

    try {
      await onClear();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button type="button" variant="outline" size="sm" disabled={disabled}>
          <History className="size-4" />
          History
        </Button>
      </SheetTrigger>

      <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Translation history</SheetTitle>
          <SheetDescription>View and reuse translations stored in this browser.</SheetDescription>
        </SheetHeader>

        {error && (
          <div className="px-4">
            <Alert variant="destructive">
              <AlertDescription>
                <p>{error}</p>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  disabled={busy || loading}
                  onClick={() => void onRetry()}
                >
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          </div>
        )}

        {loading ? (
          <p className="px-4 text-sm text-muted-foreground">Loading history...</p>
        ) : entries.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <History className="size-10 text-muted-foreground" />

            <p className="font-medium">No saved translations</p>

            <p className="text-sm text-muted-foreground">
              Your next translations will appear here.
            </p>
          </div>
        ) : (
          <ScrollArea className="min-h-0 flex-1">
            <div className="space-y-3 px-4 pb-4">
              {entries.map((entry) => (
                <div key={entry.id} className="space-y-3 rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">
                    {languageLabel(entry.detectedSourceLang)}
                    {' → '}
                    {languageLabel(entry.targetLang)}
                  </p>

                  <p className="line-clamp-3 text-sm font-medium whitespace-pre-wrap wrap-break-word">
                    {entry.text}
                  </p>

                  <p className="line-clamp-3 text-sm whitespace-pre-wrap wrap-break-word text-muted-foreground">
                    {entry.translatedText}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {dateFormatter.format(entry.createdAt)}
                  </p>

                  <div className="flex items-center justify-between gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={disabled || busy}
                      onClick={() => handleReuse(entry)}
                    >
                      <RotateCcw className="size-3" />
                      Reuse
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={busy}
                      aria-label="Delete translation"
                      title="Delete translation"
                      onClick={() => void handleRemove(entry.id)}
                    >
                      <Trash2 className="size-4 text-muted-foreground" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}

        {entries.length > 0 && (
          <div className="border-t p-4">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full text-destructive"
                  disabled={busy || loading}
                >
                  <Trash2 className="size-4" />
                  Clear history
                </Button>
              </AlertDialogTrigger>

              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Clear history?</AlertDialogTitle>

                  <AlertDialogDescription>
                    All translations stored in this browser will be deleted. This action cannot be
                    undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>

                  <AlertDialogAction onClick={() => void handleClear()}>Confirm</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
