import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getCategoryBySlug } from '@/lib/mock-data';
import { Skeleton } from '@/components/ui/Skeleton';
import { CourseCatalogClient } from '@/components/features/CourseCatalogClient';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import type { BreadcrumbItem } from '@/components/ui/Breadcrumbs';
import { DEFAULT_OG_IMAGES } from '@/lib/constants';

// ─── Metadata ─────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const category = await getCategoryBySlug(params.slug);

  if (!category) {
    return { title: 'التصنيف غير موجود' };
  }

  const title = `دورات ${category.name} | أبو سفيان`;
  const description = `تصفح جميع الدورات التدريبية في تصنيف ${category.name}`;

  return {
    title,
    description,
    openGraph: {
      images: DEFAULT_OG_IMAGES,
      title,
      description,
    },
  };
}

// ─── Skeleton ──────────────────────────────────────────────────

function CategoryCatalogSkeleton() {
  return (
    <div className="flex flex-col lg:flex-row gap-8">
      <aside className="w-full lg:w-64 shrink-0">
        <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-5 space-y-5">
          <Skeleton variant="text" width="80px" height="20px" />
          <div className="flex gap-2">
            <Skeleton variant="rectangular" width="80px" height="32px" className="rounded-md" />
            <Skeleton variant="rectangular" width="80px" height="32px" className="rounded-md" />
          </div>
          <hr className="border-glass-white-8" />
          <Skeleton variant="text" width="100px" height="20px" />
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} variant="text" width="100%" height="20px" />
          ))}
        </div>
      </aside>
      <div className="flex-1">
        <div className="flex justify-between items-center mb-6">
          <Skeleton variant="text" width="160px" height="28px" />
          <Skeleton variant="rectangular" width="140px" height="40px" className="rounded-md" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} variant="card" className="rounded-[var(--radius-lg)]" />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Page Component ───────────────────────────────────────────

export default async function CategoryPage({
  params,
}: {
  params: { slug: string };
}) {
  const category = await getCategoryBySlug(params.slug);

  if (!category) {
    notFound();
  }

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: 'الرئيسية', href: '/' },
    { label: 'الدورات', href: '/courses' },
    { label: category.name },
  ];

  return (
    <main className="section py-8">
      <div className="container">
        <Breadcrumbs items={breadcrumbItems} className="mb-6" />
        <h1 className="text-3xl font-bold text-text-primary mb-8">دورات {category.name}</h1>
        <Suspense fallback={<CategoryCatalogSkeleton />}>
          <CourseCatalogClient
            initialCategorySlug={category.slug}
            initialCategoryName={category.name}
          />
        </Suspense>
      </div>
    </main>
  );
}
