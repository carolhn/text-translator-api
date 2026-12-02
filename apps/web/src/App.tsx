import { Translator } from '@/components/translator';
import { UsageWidget } from '@/components/usage-widget';
import { useUsage } from '@/hooks/use-usage';

export default function App() {
  const { state: usage, refresh } = useUsage();

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 sm:p-8">
      <Translator onTranslationSuccess={refresh} />

      <UsageWidget state={usage} onRetry={refresh} />
    </main>
  );
}
