import { Button } from "@playdary/design-system";

type LoadErrorProps = { text: string; onRetry: () => void };

export const LoadError = ({ text, onRetry }: LoadErrorProps) => (
  <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium text-destructive">
    {text}
    <Button variant="outline" size="sm" onClick={onRetry}>
      Spróbuj ponownie
    </Button>
  </div>
);
