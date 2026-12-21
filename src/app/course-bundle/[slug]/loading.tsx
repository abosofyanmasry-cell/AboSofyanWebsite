import { Skeleton } from '@/components/ui/Skeleton';

export default function BundleDetailLoading() {
  return (
    <div className="container py-16 space-y-8">
      {/* Breadcrumb skeleton */}
      <Skeleton variant="text" width="300px" height="20px" />

      {/* Bundle badge skeleton */}
      <div className="flex gap-2">
        <Skeleton variant="rectangular" width="80px" height="24px" className="rounded-md" />
        <Skeleton variant="rectangular" width="80px" height="24px" className="rounded-md" />
      </div>

      {/* Countdown skeleton */}
      <Skeleton variant="rectangular" width="100%" height="64px" className="rounded-[var(--radius-md)]" />

      {/* Course header skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <Skeleton variant="rectangular" height={360} className="rounded-2xl" />
          <Skeleton variant="text" width="80%" height="32px" />
          <Skeleton variant="text" width="60%" height="20px" count={3} />
        </div>
        <div className="space-y-4">
          <Skeleton variant="card" height={300} />
        </div>
      </div>

      {/* Included courses skeleton */}
      <div className="space-y-4">
        <Skeleton variant="text" width="200px" height="28px" />
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} variant="rectangular" height={64} className="rounded-lg" />
        ))}
      </div>

      {/* Value props skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} variant="card" height={120} className="rounded-[var(--radius-md)]" />
        ))}
      </div>
    </div>
  );
}
