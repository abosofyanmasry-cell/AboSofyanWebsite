import type { Metadata } from 'next';
import { getMaintenance } from '@/lib/maintenance';
import { MAINTENANCE_DEFAULT_MESSAGE } from '@/lib/maintenance-shared';
import { MaintenanceScreen } from './MaintenanceScreen';

// صفحة شبه ثابتة (ISR): تُخدم من الكاش وتتحدّث عند تغيير الرسالة من لوحة المدير
export const revalidate = 60;

export const metadata: Metadata = {
  title: 'الموقع في صيانة',
  robots: { index: false, follow: false },
};

export default async function MaintenancePage() {
  let message = '';
  try {
    message = (await getMaintenance()).message;
  } catch {
    /* نعرض الرسالة الافتراضية */
  }
  return <MaintenanceScreen message={message.trim() || MAINTENANCE_DEFAULT_MESSAGE} />;
}
