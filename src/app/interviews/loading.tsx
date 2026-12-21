import { Skeleton } from '@/components/ui/Skeleton';

export default function InterviewsLoading() {
  return (
    <div className="container py-16 space-y-8">
      {/* Page header skeleton */}
      <div className="text-center">
        <Skeleton variant="rectangular" className="h-24 w-96 mx-auto rounded-[var(--radius-lg)]" />
      </div>

      {/* Video grid skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Skeleton key={i} variant="card" height={260} />
        ))}
      </div>

      {/* Load More skeleton */}
      <div className="text-center">
        <Skeleton variant="rectangular" className="h-12 w-44 mx-auto rounded-[var(--radius-md)]" />
      </div>
    </div>
  );
}
