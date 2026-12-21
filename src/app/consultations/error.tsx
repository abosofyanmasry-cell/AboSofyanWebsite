'use client';

import { Button } from '@/components/ui/Button';

export default function ConsultationsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container py-16 text-center">
      <h2 className="text-2xl font-bold text-text-primary mb-4">
        عذراً، حدث خطأ أثناء تحميل صفحة الاستشارات
      </h2>
      <p className="text-text-secondary mb-8">
        {error.message || 'يرجى المحاولة مرة أخرى'}
      </p>
      <Button variant="primary" onClick={reset}>
        حاول مرة أخرى
      </Button>
    </div>
  );
}
