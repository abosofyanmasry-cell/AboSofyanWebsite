import { Skeleton } from '@/components/ui/Skeleton';

export default function ConsultationsLoading() {
  return (
    <div className="container py-16 space-y-12">
      {/* Hero skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          <Skeleton variant="text" width="120px" height="24px" />
          <Skeleton variant="text" width="90%" height="40px" />
          <Skeleton variant="text" width="70%" height="20px" count={2} />
        </div>
        <Skeleton variant="rectangular" height={320} className="rounded-2xl" />
      </div>

      {/* Value Props skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} variant="card" height={200} />
        ))}
      </div>

      {/* Pricing skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} variant="card" height={300} />
        ))}
      </div>
    </div>
  );
}
