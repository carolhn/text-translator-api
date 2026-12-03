import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { WifiOff } from 'lucide-react';

export function OfflineBanner() {
  return (
    <Alert role="status" className="border-amber-500/50 bg-amber-500/10">
      <WifiOff className="size-4 text-amber-600 dark:text-amber-400" />

      <AlertTitle>Você está offline</AlertTitle>

      <AlertDescription>
        Novas traduções estão temporariamente indisponíveis. Você ainda pode consultar e reutilizar
        seu histórico.
      </AlertDescription>
    </Alert>
  );
}
