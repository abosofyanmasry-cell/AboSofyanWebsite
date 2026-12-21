import { unstable_cache } from 'next/cache';
import { connectToDatabase } from '@/lib/mongodb';
import { SiteMaintenance } from '@/models/SiteMaintenance';

export interface MaintenanceState {
  enabled: boolean;
  message: string;
}

/**
 * حالة وضع الصيانة — مخزّنة في كاش Next لمدة دقيقة، وتُبطَل فورًا عبر
 * revalidateTag('maintenance') عند تغييرها من لوحة المدير. لذلك فحصها
 * (من الـ middleware أو الصفحة) لا يضرب MongoDB تقريبًا.
 */
export const getMaintenance = unstable_cache(
  async (): Promise<MaintenanceState> => {
    await connectToDatabase();
    const doc = await SiteMaintenance.findOne({ key: 'main' })
      .select('enabled message')
      .lean<{ enabled?: boolean; message?: string } | null>();
    return { enabled: !!doc?.enabled, message: doc?.message ?? '' };
  },
  ['site-maintenance'],
  { tags: ['maintenance'], revalidate: 60 }
);
