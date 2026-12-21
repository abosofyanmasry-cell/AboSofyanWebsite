'use client';

import { Button } from '@/components/ui/Button';

export default function ArticlesError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container py-24 text-center">
      <h2 className="mb-4 text-2xl font-bold text-text-primary">عذرًا، حدث خطأ أثناء تحميل المقالات</h2>
      <p className="mb-8 text-text-secondary">{error.message || 'يرجى المحاولة مرة أخرى'}</p>
      <Button variant="primary" onClick={reset}>
        حاول مرة أخرى
      </Button>
    </div>
  );
}
