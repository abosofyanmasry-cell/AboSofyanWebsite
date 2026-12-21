'use client';

import { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { getUsersVsRevenueTrend, type UsersRevenueTrendPoint } from '@/actions/admin-stats';
import { LoadingBars } from './LoadingBars';

export function UsersRevenueLineChart() {
  const [data, setData] = useState<UsersRevenueTrendPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getUsersVsRevenueTrend().then((d) => {
      setData(d);
      setLoading(false);
    });
  }, []);

  const hasData = data.some((d) => d.users > 0 || d.revenue > 0);

  return (
    <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-6">
      <h3 className="font-bold text-text-primary mb-1">المستخدمون مقابل الإيرادات</h3>
      <p className="text-text-secondary text-xs mb-4">مقارنة شهرية بين المستخدمين الجدد والإيرادات التقديرية</p>

      {loading ? (
        <LoadingBars label="جاري تحميل البيانات..." />
      ) : !hasData ? (
        <p className="text-text-secondary text-sm py-10 text-center">
          لا توجد بيانات كافية بعد لعرض هذا الرسم البياني.
        </p>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={data}>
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
            <Line
              type="monotone"
              dataKey="users"
              name="المستخدمون الجدد"
              stroke="var(--color-accent, #06b6d4)"
              strokeWidth={2.5}
              dot={{ r: 3 }}
            />
            <Line
              type="monotone"
              dataKey="revenue"
              name="الإيرادات (جنيه)"
              stroke="#8b5cf6"
              strokeWidth={2.5}
              dot={{ r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
