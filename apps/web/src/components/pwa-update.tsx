import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Download, RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export function PwaUpdate() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  function handleDismiss() {
    setOfflineReady(false);
    setNeedRefresh(false);
  }

  if (!offlineReady && !needRefresh) return null;

  return (
    <div
      className="fixed bottom-20 left-4 right-4 z-50 sm:left-auto sm:right-6 sm:w-96"
      role="status"
    >
      <Alert className="bg-background shadow-lg">
        {needRefresh ? <RefreshCw className="size-4" /> : <Download className="size-4" />}

        <AlertTitle>
          {needRefresh ? 'New version available' : 'Application available offline'}
        </AlertTitle>

        <AlertDescription>
          {needRefresh
            ? 'Update the application to use the latest version.'
            : 'You can access the application and view your history without an internet connection.'}
        </AlertDescription>

        <div className="col-start-2 mt-2 flex flex-wrap gap-2">
          {needRefresh && (
            <Button size="sm" onClick={() => void updateServiceWorker(true)}>
              <RefreshCw className="size-4" />
              Atualizar
            </Button>
          )}

          <Button size="sm" variant="outline" onClick={handleDismiss}>
            <X className="size-4" />
            Fechar
          </Button>
        </div>
      </Alert>
    </div>
  );
}
