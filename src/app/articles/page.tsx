import type { Metadata } from 'next';
import { SITE_NAME, DEFAULT_OG_IMAGES } from '@/lib/constants';
import { getPublishedArticles } from '@/actions/articles';
import { ArticlesClient } from './ArticlesClient';

export const metadata: Metadata = {
  title: 'المقالات',
  description:
    'مقالات عملية في بناء براند الملابس والتصنيع والتسويق والبيع، مكتوبة من واقع التجربة لتختصر عليك الطريق.',
  alternates: { canonical: '/articles' },
  openGraph: {
    images: DEFAULT_OG_IMAGES,
    title: `المقالات | ${SITE_NAME}`,
    description: 'مقالات عملية في بناء براند الملابس والتصنيع والتسويق والبيع.',
  },
};

// صفحة مخزنة مؤقتًا وتتجدد فورًا عند أي تعديل من لوحة المدير
export const revalidate = 300;

export default async function ArticlesPage() {
  const articles = await getPublishedArticles();

  return (
    <>
      <section className="section pb-0">
        <div className="container text-center">
          <span className="kicker mb-5">المقالات</span>
          <h1 className="mx-auto max-w-3xl text-3xl font-extrabold leading-[1.3] tracking-tight text-text-primary md:text-5xl">
            خبرة سنين في مقالات تقرأها في دقائق
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-text-secondary md:text-lg">
            أفكار وتجارب عملية في بناء براند الملابس، من أول فكرة وحتى أول مبيعات، بدون حشو.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <ArticlesClient articles={articles} />
        </div>
      </section>
    </>
  );
}
