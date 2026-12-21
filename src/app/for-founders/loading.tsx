import { Skeleton } from '@/components/ui/Skeleton';

export default function ForFoundersLoading() {
  return (
    <div className="container py-16 space-y-12">
      {/* Hero skeleton */}
      <div className="space-y-4">
        <Skeleton variant="text" width="80%" height="48px" />
        <Skeleton variant="text" width="60%" height="20px" count={2} />
        <div className="flex gap-4 mt-6">
          <Skeleton variant="rectangular" width="180px" height="48px" className="rounded-md" />
          <Skeleton variant="rectangular" width="180px" height="48px" className="rounded-md" />
        </div>
      </div>

      {/* Video skeleton */}
      <Skeleton variant="rectangular" height={400} className="rounded-2xl" />

      {/* Program details skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} variant="card" height={180} />
        ))}
      </div>

      {/* Day cards skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} variant="card" height={280} />
        ))}
      </div>

      {/* Pricing skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[1, 2].map((i) => (
          <Skeleton key={i} variant="card" height={350} />
        ))}
      </div>
    </div>
  );
}
