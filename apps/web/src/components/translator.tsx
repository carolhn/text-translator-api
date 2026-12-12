import { CopyTranslationButton } from '@/components/copy-translation-button';
import { LanguageSelect } from '@/components/language-select';
import { TranslationHistory } from '@/components/translation-history';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useLanguages } from '@/hooks/use-languages';
import { useTranslationHistory } from '@/hooks/use-translation-history';
import { translate } from '@/lib/api';
import { MAX_TEXT_LENGTH } from '@/lib/config';
import { describeError } from '@/lib/error-messages';
import { detectSourceLanguage } from '@/lib/language-detection';
import { swapLanguages } from '@/lib/language-swap';
import { AUTO_DETECT, areLanguagesEquivalent } from '@/lib/languages';
import type { TranslationHistoryEntry } from '@/types/translation-history';
import type { TranslateResponse } from '@translator/shared';
import { ArrowLeftRight } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';

type Status =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'success'; result: TranslateResponse }
  | { kind: 'redundant'; detectedSourceLang: string }
  | { kind: 'error'; message: string };

type TranslatorProps = {
  isOnline: boolean;
};

export function Translator({ isOnline }: TranslatorProps) {
  const { state: languages, retry } = useLanguages(isOnline);
  const history = useTranslationHistory();

  const [text, setText] = useState('');
  const [sourceLang, setSourceLang] = useState(AUTO_DETECT);
  const [targetLang, setTargetLang] = useState('PT-BR');
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  const tooLong = text.length > MAX_TEXT_LENGTH;
  const isLoading = status.kind === 'loading';

  const detectedSourceLang = useMemo(() => {
    if (tooLong) {
      return null;
    }

    return detectSourceLanguage(text);
  }, [text, tooLong]);

  const hasSourceLanguageMismatch =
    sourceLang !== AUTO_DETECT &&
    detectedSourceLang !== null &&
    !areLanguagesEquivalent(sourceLang, detectedSourceLang);

  const effectiveSourceLang =
    sourceLang === AUTO_DETECT
      ? status.kind === 'redundant'
        ? status.detectedSourceLang
        : detectedSourceLang
      : sourceLang;

  const isRedundantTranslation =
    (effectiveSourceLang !== null && areLanguagesEquivalent(effectiveSourceLang, targetLang)) ||
    (detectedSourceLang !== null && areLanguagesEquivalent(detectedSourceLang, targetLang));

  const sourceLangForSwap =
    sourceLang === AUTO_DETECT && status.kind === 'success'
      ? status.result.detectedSourceLang
      : effectiveSourceLang;

  const swappedLanguages =
    languages.status === 'ready'
      ? swapLanguages(sourceLangForSwap, targetLang, languages.source, languages.target)
      : null;

  const canSwap = !isLoading && swappedLanguages !== null;

  const canSubmit =
    isOnline &&
    languages.status === 'ready' &&
    !isLoading &&
    text.trim().length > 0 &&
    !tooLong &&
    !isRedundantTranslation;

  function handleSwapLanguages() {
    if (!canSwap || !swappedLanguages) return;

    setSourceLang(swappedLanguages.sourceLang);
    setTargetLang(swappedLanguages.targetLang);

    if (status.kind === 'success') {
      setText(status.result.translatedText);
    }

    setStatus({ kind: 'idle' });
  }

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

      if (
        sourceLang === AUTO_DETECT &&
        areLanguagesEquivalent(result.detectedSourceLang, targetLang)
      ) {
        setStatus({
          kind: 'redundant',
          detectedSourceLang: result.detectedSourceLang,
        });

        return;
      }

      setStatus({ kind: 'success', result });
    } catch (error) {
      setStatus({
        kind: 'error',
        message: describeError(error),
      });

      return;
    }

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
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-end">
            <LanguageSelect
              id="source-lang"
              label="From"
              value={sourceLang}
              options={languages.status === 'ready' ? languages.source : []}
              preferredCodes={['EN', 'PT']}
              allowAutoDetect
              disabled={languages.status !== 'ready' || isLoading}
              onValueChange={(value) => {
                setSourceLang(value);
                setStatus({ kind: 'idle' });
              }}
            />

            <Button
              type="button"
              variant="outline"
              size="icon"
              className="mx-auto size-8 sm:mb-2"
              disabled={!canSwap}
              onClick={handleSwapLanguages}
              aria-label="Swap languages"
              title="Swap languages"
            >
              <ArrowLeftRight className="size-5 rotate-90 sm:rotate-0" aria-hidden="true" />
            </Button>

            <LanguageSelect
              id="target-lang"
              label="To"
              value={targetLang}
              options={languages.status === 'ready' ? languages.target : []}
              preferredCodes={['EN-US', 'EN-GB', 'PT-BR', 'PT-PT']}
              disabled={languages.status !== 'ready' || isLoading}
              onValueChange={(value) => {
                setTargetLang(value);
                setStatus({ kind: 'idle' });
              }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="text">Text</Label>

            <Textarea
              id="text"
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setStatus({ kind: 'idle' });
              }}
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
          {hasSourceLanguageMismatch && !isRedundantTranslation && (
            <Alert role="status">
              <AlertTitle>Source language mismatch</AlertTitle>

              <AlertDescription>
                The text appears to be in {detectedLabel(detectedSourceLang)}, but{' '}
                {detectedLabel(sourceLang)} is selected as the source language. Please verify your
                selection.
              </AlertDescription>
            </Alert>
          )}
          {isRedundantTranslation && (
            <Alert role="status">
              <AlertTitle>Translation not required</AlertTitle>

              <AlertDescription>
                {areLanguagesEquivalent(sourceLang, targetLang)
                  ? 'The source and target languages are equivalent.'
                  : 'The text appears to be already in the selected target language.'}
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
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                  Detected language: {detectedLabel(status.result.detectedSourceLang)}
                </p>

                <CopyTranslationButton
                  key={status.result.translatedText}
                  text={status.result.translatedText}
                />
              </div>

              <p className="whitespace-pre-wrap">{status.result.translatedText}</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
