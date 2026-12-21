import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="glass-elevated rounded-lg p-8 max-w-md text-center">
        <h1 className="text-6xl font-bold text-accent mb-4">404</h1>
        <h2 className="text-2xl font-bold text-text-primary mb-4">
          الصفحة غير موجودة
        </h2>
        <p className="text-text-secondary mb-8">
          عذراً، الصفحة التي تبحث عنها غير متوفرة
        </p>
        <Link href="/">
          <Button variant="primary">العودة إلى الرئيسية</Button>
        </Link>
      </div>
    </div>
  );
}
