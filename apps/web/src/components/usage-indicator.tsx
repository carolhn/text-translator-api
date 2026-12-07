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
        <CardTitle>Translation quota usage</CardTitle>
        <CardDescription>Track the number of characters available for translation.</CardDescription>
      </CardHeader>

      <CardContent aria-live="polite">
        {state.status === 'loading' && (
          <div className="animate-pulse space-y-3" role="status">
            <div className="h-4 w-1/3 rounded bg-muted" />
            <div className="h-2 w-full rounded bg-muted" />
            <p className="text-xs text-muted-foreground">Checking quota usage…</p>
          </div>
        )}
        {state.status === 'offline' && (
          <Alert>
            <WifiOff className="size-4" />

            <AlertTitle>Quota unavailable offline</AlertTitle>

            <AlertDescription>
              Connect to the internet to check your updated quota usage.
            </AlertDescription>
          </Alert>
        )}
        {state.status === 'error' && (
          <Alert variant="destructive">
            <AlertTitle>Could not check the quota</AlertTitle>

            <AlertDescription>
              <p>{state.message}</p>

              <Button type="button" variant="outline" size="sm" className="mt-2" onClick={onRetry}>
                Try again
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

  const percentageLabel = percentage.toLocaleString('en-US', {
    maximumFractionDigits: 1,
  });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">
          {formatCharacters(usedCharacters)} of {formatCharacters(limitCharacters)}
        </p>

        <span className="text-sm text-muted-foreground">{percentageLabel}%</span>
      </div>

      <Progress value={percentage} aria-label="Translation quota usage" />

      <p className="text-xs text-muted-foreground">
        {formatCharacters(remainingCharacters)} characters remaining
      </p>

      {level === 'warning' && (
        <Alert className="border-amber-500/50">
          <AlertTitle>Watch your usage</AlertTitle>
          <AlertDescription>You are approaching the quota limit.</AlertDescription>
        </Alert>
      )}

      {level === 'critical' && (
        <Alert variant="destructive">
          <AlertTitle>
            {percentage >= 100 ? 'Quota exhausted' : 'Quota nearly exhausted'}
          </AlertTitle>

          <AlertDescription>
            {percentage >= 100
              ? 'The character limit has been reached.'
              : 'Only a few characters remain available for translation.'}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
