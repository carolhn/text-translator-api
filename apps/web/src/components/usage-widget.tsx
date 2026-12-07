import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { UsageIndicator } from '@/components/usage-indicator';
import type { UsageState } from '@/hooks/use-usage';
import { ChartNoAxesColumn } from 'lucide-react';

type UsageWidgetProps = {
  state: UsageState;
  onRetry: () => void;
};

export function UsageWidget({ state, onRetry }: UsageWidgetProps) {
  return (
    <div className="fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6">
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            size="icon"
            className="size-12 rounded-full shadow-lg"
            aria-label="Indicador de uso da cota"
            title="Indicador de uso da cota"
          >
            <ChartNoAxesColumn className="size-5" />
          </Button>
        </PopoverTrigger>

        <PopoverContent
          side="top"
          align="end"
          sideOffset={12}
          className="w-80 max-w-[calc(100vw-2rem)] border-0 p-0 shadow-lg"
        >
          <UsageIndicator state={state} onRetry={onRetry} />
        </PopoverContent>
      </Popover>
    </div>
  );
}
