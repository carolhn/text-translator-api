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
import { translate } from '@/lib/api';
import { MAX_TEXT_LENGTH } from '@/lib/config';
import { describeError } from '@/lib/error-messages';
import { AUTO_DETECT } from '@/lib/languages';
import type { TranslateResponse } from '@translator/shared';
import { useState, type FormEvent } from 'react';

type Status =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'success'; result: TranslateResponse }
  | { kind: 'error'; message: string };

type TranslatorProps = {
  onTranslationSuccess?: () => void;
};

export function Translator({ onTranslationSuccess }: TranslatorProps) {
  const { state: languages, retry } = useLanguages();
  const [text, setText] = useState('');
  const [sourceLang, setSourceLang] = useState(AUTO_DETECT);
  const [targetLang, setTargetLang] = useState('PT-BR');
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  const tooLong = text.length > MAX_TEXT_LENGTH;
  const canSubmit =
    languages.status === 'ready' && status.kind !== 'loading' && text.trim().length > 0 && !tooLong;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;

    setStatus({ kind: 'loading' });

    try {
      const result = await translate({
        text,
        targetLang,
        ...(sourceLang !== AUTO_DETECT && { sourceLang }),
      });

      setStatus({ kind: 'success', result });
    } catch (error) {
      setStatus({
        kind: 'error',
        message: describeError(error),
      });

      return;
    }

    onTranslationSuccess?.();
  }

  function detectedLabel(code: string): string {
    if (languages.status !== 'ready') return code;
    return languages.source.find((option) => option.code === code)?.label ?? code;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Text Translator</CardTitle>
        <CardDescription>Traduza textos curtos entre dezenas de idiomas.</CardDescription>
      </CardHeader>
      <CardContent>
        {languages.status === 'error' && (
          <Alert variant="destructive" className="mb-4">
            <AlertTitle>Não foi possível carregar os idiomas</AlertTitle>
            <AlertDescription>
              <p>{languages.message}</p>
              <Button type="button" variant="outline" size="sm" className="mt-2" onClick={retry}>
                Tentar novamente
              </Button>
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="source-lang">De</Label>
              <Select
                value={sourceLang}
                onValueChange={setSourceLang}
                disabled={languages.status !== 'ready'}
              >
                <SelectTrigger id="source-lang" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={AUTO_DETECT}>Detectar automaticamente</SelectItem>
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
              <Label htmlFor="target-lang">Para</Label>
              <Select
                value={targetLang}
                onValueChange={setTargetLang}
                disabled={languages.status !== 'ready'}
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
            <Label htmlFor="text">Texto</Label>
            <Textarea
              id="text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={6}
              placeholder="Digite ou cole o texto aqui"
              aria-describedby="text-counter"
              aria-invalid={tooLong}
            />
            <p
              id="text-counter"
              className={`text-right text-xs ${tooLong ? 'text-destructive' : 'text-muted-foreground'}`}
            >
              {text.length} / {MAX_TEXT_LENGTH}
            </p>
          </div>

          <Button type="submit" disabled={!canSubmit}>
            {status.kind === 'loading' ? 'Traduzindo…' : 'Traduzir'}
          </Button>
        </form>

        <div aria-live="polite" className="mt-6">
          {status.kind === 'error' && (
            <Alert variant="destructive">
              <AlertTitle>Não foi possível traduzir</AlertTitle>
              <AlertDescription>{status.message}</AlertDescription>
            </Alert>
          )}

          {status.kind === 'success' && (
            <div className="space-y-2 rounded-md border p-4">
              <p className="text-xs text-muted-foreground">
                Idioma detectado: {detectedLabel(status.result.detectedSourceLang)}
              </p>
              <p className="whitespace-pre-wrap">{status.result.translatedText}</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
