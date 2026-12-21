import { Skeleton } from '@/components/ui/Skeleton';

export default function AboutLoading() {
  return (
    <div className="container py-16 space-y-12">
      {/* Bio hero skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <Skeleton variant="rectangular" className="aspect-[3/4] max-w-md mx-auto rounded-[var(--radius-lg)]" />
        <div className="space-y-4">
          <Skeleton variant="text" width="70%" height="40px" />
          <Skeleton variant="text" width="100%" height="20px" count={5} />
          <div className="grid grid-cols-2 gap-4 mt-6">
            <Skeleton variant="card" height={120} />
            <Skeleton variant="card" height={120} />
          </div>
        </div>
      </div>

      {/* Media skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} variant="card" height={220} />
        ))}
      </div>

      {/* Timeline skeleton */}
      <div className="max-w-3xl mx-auto space-y-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex gap-4">
            <Skeleton variant="circular" width="16px" height="16px" />
            <div className="flex-1 space-y-2">
              <Skeleton variant="text" width="80px" height="16px" />
              <Skeleton variant="text" width="60%" height="24px" />
              <Skeleton variant="text" width="100%" height="16px" count={2} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
