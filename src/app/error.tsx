'use client';

import { Button } from '@/components/ui/Button';

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="glass-elevated rounded-lg p-8 max-w-md text-center">
        <h2 className="text-2xl font-bold text-text-primary mb-4">
          عذراً، حدث خطأ ما
        </h2>
        <p className="text-text-secondary mb-8">
          {error.message || 'يرجى المحاولة مرة أخرى'}
        </p>
        <Button variant="primary" onClick={reset}>
          حاول مرة أخرى
        </Button>
      </div>
    </div>
  );
}
