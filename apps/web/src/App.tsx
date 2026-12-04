import { OfflineBanner } from '@/components/offline-banner';
import { PwaUpdate } from '@/components/pwa-update';
import { ThemeToggle } from '@/components/theme-toggle';
import { Translator } from '@/components/translator';
import { UsageWidget } from '@/components/usage-widget';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { useUsage } from '@/hooks/use-usage';

export default function App() {
  const isOnline = useOnlineStatus();

  const { state: usage, refresh } = useUsage(isOnline);

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 sm:p-8">
      <header className="flex justify-end">
        <ThemeToggle />
      </header>

      {!isOnline && <OfflineBanner />}

      <Translator isOnline={isOnline} onTranslationSuccess={refresh} />

      <UsageWidget state={usage} onRetry={refresh} />

      <PwaUpdate />
    </main>
  );
}
