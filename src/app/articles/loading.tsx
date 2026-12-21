import { Skeleton } from '@/components/ui/Skeleton';

export default function ArticlesLoading() {
  return (
    <div className="container space-y-10 py-24">
      <div className="space-y-4 text-center">
        <Skeleton variant="rectangular" className="mx-auto h-8 w-28 rounded-full" />
        <Skeleton variant="rectangular" className="mx-auto h-14 w-full max-w-2xl rounded-[var(--radius-md)]" />
      </div>
      <Skeleton variant="rectangular" className="mx-auto h-12 w-full max-w-3xl rounded-full" />
      <Skeleton variant="rectangular" className="h-80 w-full rounded-[var(--radius-lg)]" />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} variant="card" height={340} />
        ))}
      </div>
    </div>
  );
}
