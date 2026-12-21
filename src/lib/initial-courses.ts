// ============================================================
// الدورات المضمّنة في HTML الصفحة (الرئيسية + /courses) — بدون cookies/headers
// حتى تبقى الصفحتان ثابتتين (تُخدَّمان فورًا من الكاش) ولا تُبنى مع كل زيارة.
// تُحسب الأسعار بالجنيه (الافتراضي)، وزائر USD يجلب الأسعار الصحيحة من المتصفح
// (انظر isVisitorUSD). الكاش يُبطَل عند أي تعديل على دورة (revalidateTag('courses')).
// ============================================================

import { unstable_cache } from 'next/cache';
import { getCoursesFromDB } from '@/actions/course';
import { withResolvedPrice } from '@/lib/currency';
import type { Course } from '@/types';

const fetchCoursesCached = unstable_cache(
  async (): Promise<Course[]> => {
    const courses = await getCoursesFromDB({ type: 'all', sort: 'newest' });
    // getCoursesFromDB يبتلع أخطاء القاعدة ويعيد [] — لا نخزّن ذلك في الكاش
    if (!courses || courses.length === 0) throw new Error('no-courses');
    return JSON.parse(JSON.stringify(courses.map((c) => withResolvedPrice(c, 'EGP')))) as Course[];
  },
  ['initial-courses-egp'],
  { tags: ['courses'], revalidate: 60 }
);

export async function getInitialCourses(): Promise<Course[] | undefined> {
  try {
    return await fetchCoursesCached();
  } catch {
    return undefined; // العميل يجلبها بنفسه كالسابق
  }
}
