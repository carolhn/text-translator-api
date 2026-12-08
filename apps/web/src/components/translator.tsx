import { TranslationHistory } from '@/components/translation-history';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useLanguages } from '@/hooks/use-languages';
import { useTranslationHistory } from '@/hooks/use-translation-history';
import { translate } from '@/lib/api';
import { MAX_TEXT_LENGTH } from '@/lib/config';
import { describeError } from '@/lib/error-messages';
import { detectSourceLanguage } from '@/lib/language-detection';
import { AUTO_DETECT, areLanguagesEquivalent } from '@/lib/languages';
import type { TranslationHistoryEntry } from '@/types/translation-history';
import type { TranslateResponse } from '@translator/shared';
import { useMemo, useState, type FormEvent } from 'react';

type Status =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'success'; result: TranslateResponse }
  | { kind: 'error'; message: string };

type TranslatorProps = {
  isOnline: boolean;
  onTranslationSuccess?: () => void;
};

export function Translator({ isOnline, onTranslationSuccess }: TranslatorProps) {
  const { state: languages, retry } = useLanguages(isOnline);
  const history = useTranslationHistory();

  const [text, setText] = useState('');
  const [sourceLang, setSourceLang] = useState(AUTO_DETECT);
  const [targetLang, setTargetLang] = useState('PT-BR');
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  const tooLong = text.length > MAX_TEXT_LENGTH;
  const isLoading = status.kind === 'loading';

  const detectedSourceLang = useMemo(() => {
    if (sourceLang !== AUTO_DETECT || tooLong) {
      return null;
    }

    return detectSourceLanguage(text);
  }, [sourceLang, text, tooLong]);

  const effectiveSourceLang = sourceLang === AUTO_DETECT ? detectedSourceLang : sourceLang;

  const isRedundantTranslation =
    effectiveSourceLang !== null && areLanguagesEquivalent(effectiveSourceLang, targetLang);

  const canSubmit =
    isOnline &&
    languages.status === 'ready' &&
    !isLoading &&
    text.trim().length > 0 &&
    !tooLong &&
    !isRedundantTranslation;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit) return;

    setStatus({ kind: 'loading' });

    const payload = {
      text,
      targetLang,
      ...(sourceLang !== AUTO_DETECT && { sourceLang }),
    };

    let result: TranslateResponse;

    try {
      result = await translate(payload);

      setStatus({ kind: 'success', result });
    } catch (error) {
      setStatus({
        kind: 'error',
        message: describeError(error),
      });

      return;
    }

    onTranslationSuccess?.();

    void history.add({
      ...payload,
      translatedText: result.translatedText,
      detectedSourceLang: result.detectedSourceLang,
    });
  }

  function handleReuse(entry: TranslationHistoryEntry) {
    if (isLoading) return;

    setText(entry.text);
    setSourceLang(entry.sourceLang ?? AUTO_DETECT);
    setTargetLang(entry.targetLang);

    setStatus({
      kind: 'success',
      result: {
        translatedText: entry.translatedText,
        detectedSourceLang: entry.detectedSourceLang,
      },
    });
  }

  function detectedLabel(code: string): string {
    if (languages.status !== 'ready') return code;

    return languages.source.find((option) => option.code === code)?.label ?? code;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle>Text Translator</CardTitle>

          <TranslationHistory
            entries={history.entries}
            loading={history.loading}
            error={history.error}
            disabled={isLoading}
            onReuse={handleReuse}
            onRemove={history.remove}
            onClear={history.clear}
            onRetry={history.refresh}
          />
        </div>

        <CardDescription>Translate short text between dozens of languages.</CardDescription>
      </CardHeader>

      <CardContent>
        {languages.status === 'error' && (
          <Alert variant="destructive" className="mb-4">
            <AlertTitle>Could not load languages</AlertTitle>

            <AlertDescription>
              <p>{languages.message}</p>

              <Button type="button" variant="outline" size="sm" className="mt-2" onClick={retry}>
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        )}
        {languages.status === 'offline' && (
          <Alert className="mb-4">
            <AlertTitle>Languages unavailable offline</AlertTitle>

            <AlertDescription>
              Connect to the internet to load the language list. You can still view your translation
              history.
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="source-lang">From</Label>

              <Select
                value={sourceLang}
                onValueChange={setSourceLang}
                disabled={languages.status !== 'ready' || isLoading}
              >
                <SelectTrigger id="source-lang" className="w-full">
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value={AUTO_DETECT}>Detect automatically</SelectItem>

                  {languages.status === 'ready' &&
                    languages.source.map((option) => (
                      <SelectItem key={option.code} value={option.code}>
                        {option.label}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="target-lang">To</Label>

              <Select
                value={targetLang}
                onValueChange={setTargetLang}
                disabled={languages.status !== 'ready' || isLoading}
              >
                <SelectTrigger id="target-lang" className="w-full">
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>
                  {languages.status === 'ready' &&
                    languages.target.map((option) => (
                      <SelectItem key={option.code} value={option.code}>
                        {option.label}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="text">Text</Label>

            <Textarea
              id="text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={6}
              disabled={isLoading}
              placeholder="Type or paste text here"
              aria-describedby="text-counter"
              aria-invalid={tooLong}
            />

            <p
              id="text-counter"
              className={`text-right text-xs ${
                tooLong ? 'text-destructive' : 'text-muted-foreground'
              }`}
            >
              {text.length} / {MAX_TEXT_LENGTH}
            </p>
          </div>
          {isRedundantTranslation && (
            <Alert role="status">
              <AlertTitle>Translation not required</AlertTitle>

              <AlertDescription>
                {sourceLang === AUTO_DETECT
                  ? 'The text appears to be already in the selected target language.'
                  : 'The source and target languages are equivalent.'}
                {' Please select a different target language.'}
              </AlertDescription>
            </Alert>
          )}

          <Button type="submit" disabled={!canSubmit}>
            {isLoading ? 'Translating…' : !isOnline ? 'Offline' : 'Translate'}
          </Button>
        </form>

        <div aria-live="polite" className="mt-6">
          {status.kind === 'error' && (
            <Alert variant="destructive">
              <AlertTitle>Could not translate</AlertTitle>
              <AlertDescription>{status.message}</AlertDescription>
            </Alert>
          )}

          {status.kind === 'success' && (
            <div className="space-y-2 rounded-md border p-4">
              <p className="text-xs text-muted-foreground">
                Detected language: {detectedLabel(status.result.detectedSourceLang)}
              </p>

              <p className="whitespace-pre-wrap">{status.result.translatedText}</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
