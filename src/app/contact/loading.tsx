import { Skeleton } from '@/components/ui/Skeleton';

export default function ContactLoading() {
  return (
    <div className="container py-16 space-y-8">
      {/* Page header skeleton */}
      <div className="text-center">
        <Skeleton variant="rectangular" className="h-24 w-80 mx-auto rounded-[var(--radius-lg)]" />
      </div>

      {/* Form + details skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 max-w-5xl mx-auto">
        <div className="lg:col-span-3">
          <Skeleton variant="card" height={450} />
        </div>
        <div className="lg:col-span-2">
          <Skeleton variant="card" height={350} />
        </div>
      </div>
    </div>
  );
}
