'use client';

import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { getCategoryEnrollmentTrend, type CategoryTrendPoint } from '@/actions/admin-stats';
import { LoadingBars } from './LoadingBars';

export function StackedCategoryEnrollmentsChart() {
  const [data, setData] = useState<CategoryTrendPoint[]>([]);
  const [categories, setCategories] = useState<{ key: string; label: string; color: string }[]>(
    []
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCategoryEnrollmentTrend().then((res) => {
      setData(res.data);
      setCategories(res.categories);
      setLoading(false);
    });
  }, []);

  const hasData = categories.length > 0 && data.some((d) => categories.some((c) => (d[c.key] as number) > 0));

  return (
    <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-6">
      <h3 className="font-bold text-text-primary mb-1">التسجيلات حسب الفئة</h3>
      <p className="text-text-secondary text-xs mb-4">أكثر 4 فئات نشاطاً شهرياً خلال آخر 6 أشهر</p>

      {loading ? (
        <LoadingBars label="جاري تحميل البيانات..." />
      ) : !hasData ? (
        <p className="text-text-secondary text-sm py-10 text-center">
          لا توجد بيانات كافية بعد لعرض هذا الرسم البياني.
        </p>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--glass-white-10)" />
            <XAxis dataKey="month" tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--color-bg-default)', border: '1px solid var(--glass-white-15)', boxShadow: 'var(--shadow-lg)',
                borderRadius: '12px',
                
                color: 'var(--color-text-primary)',
                fontSize: '13px',
                direction: 'rtl',
              }}
              labelStyle={{ color: 'var(--color-text-primary)', fontWeight: 600, marginBottom: 4 }}
            />
            <Legend wrapperStyle={{ fontSize: '12px', color: 'var(--color-text-secondary)' }} />
            {categories.map((c, i) => (
              <Bar
                key={c.key}
                dataKey={c.key}
                name={c.label}
                stackId="a"
                fill={c.color}
                radius={i === categories.length - 1 ? [6, 6, 0, 0] : undefined}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
