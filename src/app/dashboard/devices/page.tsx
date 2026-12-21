import { getMyDevices } from '@/actions/insights';

export const dynamic = 'force-dynamic';

const date = (iso: string) => new Date(iso).toLocaleDateString('ar-EG', { timeZone: 'Africa/Cairo' });

export default async function MyDevicesPage() {
  const data = await getMyDevices();
  if (!data) return null;

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-1">الأجهزة المسجلة بحسابي</h1>
      <p className="text-text-secondary mb-4">
        {data.devices.length} من {data.max}. لتغيير جهاز تواصل مع الإدارة.
      </p>
      {data.devices.map((d, i) => (
        <div key={i} className="panel !p-4 mb-3">
          <p className="text-text-primary font-bold">
            {d.name}
            {d.current && <span className="text-success text-sm"> · هذا الجهاز</span>}
          </p>
          <p className="text-text-secondary text-sm">
            أضيف في {date(d.added)} · آخر ظهور {date(d.lastSeen)}
          </p>
        </div>
      ))}
    </div>
  );
}
