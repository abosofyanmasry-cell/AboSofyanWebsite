'use client';

import { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getCourseCategoryDistribution, type CategoryDistributionSlice } from '@/actions/admin-stats';
import { LoadingBars } from './LoadingBars';

const PIE_COLORS = ['#f59e0b', '#06b6d4', '#8b5cf6', '#22c55e', '#ec4899', '#3b82f6'];

export function CourseCategoryPieChart() {
  const [data, setData] = useState<CategoryDistributionSlice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCourseCategoryDistribution().then((d) => {
      setData(d);
      setLoading(false);
    });
  }, []);

  return (
    <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-6">
      <h3 className="font-bold text-text-primary mb-1">توزيع الدورات حسب الفئة</h3>
      <p className="text-text-secondary text-xs mb-4">نظرة عامة على تنوع المحتوى في المنصة</p>

      {loading ? (
        <LoadingBars label="جاري تحميل البيانات..." />
      ) : data.length === 0 ? (
        <p className="text-text-secondary text-sm py-10 text-center">
          لا توجد دورات مصنّفة بفئات بعد.
        </p>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <PieChart>
            <Pie data={data} cx="50%" cy="50%" outerRadius={95} innerRadius={58} dataKey="value" paddingAngle={3}>
              {data.map((entry, index) => (
                <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--color-bg-default)', border: '1px solid var(--glass-white-15)', boxShadow: 'var(--shadow-lg)',
                borderRadius: '12px',
                
                color: 'var(--color-text-primary)',
                fontSize: '13px',
                direction: 'rtl',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '12px', color: 'var(--color-text-secondary)' }} />
          </PieChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
