'use client';

import { useEffect, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { getEnrollmentTrend, type MonthlyTrendPoint } from '@/actions/admin-stats';

export function EnrollmentTrendChart() {
  const [data, setData] = useState<MonthlyTrendPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getEnrollmentTrend().then((d) => {
      setData(d);
      setLoading(false);
    });
  }, []);

  return (
    <div className="mt-8 bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-6">
      <h2 className="font-bold text-text-primary mb-1">نمو التسجيلات</h2>
      <p className="text-text-secondary text-xs mb-4">عدد الطلاب الجدد شهرياً خلال آخر 6 أشهر</p>

      {loading ? (
        <p className="text-text-secondary text-sm">جاري تحميل البيانات...</p>
      ) : data.every((d) => d.enrollments === 0) ? (
        <p className="text-text-secondary text-sm">لا توجد بيانات تسجيل كافية بعد لعرض الرسم البياني.</p>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorEnrollments" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-accent, #06b6d4)" stopOpacity={0.35} />
                <stop offset="95%" stopColor="var(--color-accent, #06b6d4)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--glass-white-10)" />
            <XAxis dataKey="month" tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis
              tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--color-bg-default)', border: '1px solid var(--glass-white-15)', boxShadow: 'var(--shadow-lg)',
                borderRadius: '12px',
                
                color: 'var(--color-text-primary)',
                fontSize: '13px',
                direction: 'rtl',
              }}
              labelStyle={{ color: 'var(--color-text-primary)', fontWeight: 600, marginBottom: 4 }}
              formatter={(value: number) => [`${value} طالب`, 'التسجيلات']}
            />
            <Area
              type="monotone"
              dataKey="enrollments"
              stroke="var(--color-accent, #06b6d4)"
              strokeWidth={2.5}
              fill="url(#colorEnrollments)"
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
