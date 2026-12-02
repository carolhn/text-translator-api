import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { TranslateRequest } from '@translator/shared';

export default function App() {
  const example: TranslateRequest = { text: 'Hello', targetLang: 'PT-BR' };

  return (
    <main className="mx-auto max-w-2xl p-8">
      <Card>
        <CardHeader>
          <CardTitle>Text Translator</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">Exemplo do contrato: {example.text}</p>
          <Button>Traduzir</Button>
        </CardContent>
      </Card>
    </main>
  );
}
