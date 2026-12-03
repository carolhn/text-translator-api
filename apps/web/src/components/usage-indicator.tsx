import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { UsageState } from '@/hooks/use-usage';
import { calculateUsagePercentage, formatCharacters, getUsageLevel } from '@/lib/usage';
import { WifiOff } from 'lucide-react';

type UsageIndicatorProps = {
  state: UsageState;
  onRetry: () => void;
};

export function UsageIndicator({ state, onRetry }: UsageIndicatorProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Indicador de uso da cota</CardTitle>
        <CardDescription>
          Acompanhe a quantidade de caracteres disponíveis para tradução.
        </CardDescription>
      </CardHeader>

      <CardContent aria-live="polite">
        {state.status === 'loading' && (
          <div className="animate-pulse space-y-3" role="status">
            <div className="h-4 w-1/3 rounded bg-muted" />
            <div className="h-2 w-full rounded bg-muted" />
            <p className="text-xs text-muted-foreground">Consultando uso da cota…</p>
          </div>
        )}
        {state.status === 'offline' && (
          <Alert>
            <WifiOff className="size-4" />

            <AlertTitle>Cota indisponível offline</AlertTitle>

            <AlertDescription>
              Conecte-se à internet para consultar o consumo atualizado da sua cota.
            </AlertDescription>
          </Alert>
        )}
        {state.status === 'error' && (
          <Alert variant="destructive">
            <AlertTitle>Não foi possível consultar a cota</AlertTitle>

            <AlertDescription>
              <p>{state.message}</p>

              <Button type="button" variant="outline" size="sm" className="mt-2" onClick={onRetry}>
                Tentar novamente
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {state.status === 'ready' && <UsageDetails data={state.data} />}
      </CardContent>
    </Card>
  );
}

type UsageDetailsProps = {
  data: Extract<UsageState, { status: 'ready' }>['data'];
};

function UsageDetails({ data }: UsageDetailsProps) {
  const { usedCharacters, limitCharacters, remainingCharacters } = data;

  const percentage = calculateUsagePercentage(usedCharacters, limitCharacters);

  const level = getUsageLevel(percentage);

  const percentageLabel = percentage.toLocaleString('pt-BR', {
    maximumFractionDigits: 1,
  });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">
          {formatCharacters(usedCharacters)} de {formatCharacters(limitCharacters)}
        </p>

        <span className="text-sm text-muted-foreground">{percentageLabel}%</span>
      </div>

      <Progress value={percentage} aria-label="Consumo da cota de tradução" />

      <p className="text-xs text-muted-foreground">
        {formatCharacters(remainingCharacters)} caracteres restantes
      </p>

      {level === 'warning' && (
        <Alert className="border-amber-500/50">
          <AlertTitle>Atenção ao consumo</AlertTitle>
          <AlertDescription>Você está se aproximando do limite da cota.</AlertDescription>
        </Alert>
      )}

      {level === 'critical' && (
        <Alert variant="destructive">
          <AlertTitle>{percentage >= 100 ? 'Cota esgotada' : 'Cota quase esgotada'}</AlertTitle>

          <AlertDescription>
            {percentage >= 100
              ? 'O limite de caracteres foi atingido.'
              : 'Restam poucos caracteres disponíveis para tradução.'}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
