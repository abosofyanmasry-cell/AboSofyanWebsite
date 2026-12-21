'use client';

import { useState, useEffect } from 'react';
import { createInvitationCode } from '@/actions/invitation';
import { Button } from '@/components/ui';
import { Ticket } from 'lucide-react';

interface CourseOption {
  slug: string;
  title: string;
  _id: string;
}

export default function AdminCodesPage() {
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/courses?type=all')
      .then((res) => res.json())
      .then((data: CourseOption[]) => {
        setCourses(data);
        if (data.length > 0) setSelectedSlug(data[0].slug);
      })
      .catch(() => setError('فشل تحميل قائمة الدورات'));
  }, []);

  const handleGenerate = async () => {
    setLoading(true);
    setError('');
    setGeneratedCode('');

    const course = courses.find((c) => c.slug === selectedSlug);
    if (!course) {
      setError('يرجى اختيار دورة');
      setLoading(false);
      return;
    }

    const result = await createInvitationCode(course._id, course.slug, course.title);
    if (result.success && result.code) {
      setGeneratedCode(result.code);
    } else {
      setError(result.error || 'فشل إنشاء الكود');
    }
    setLoading(false);
  };

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold text-text-primary mb-6">إنشاء أكواد دعوة</h1>

      <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-6">
        <label className="block text-text-primary font-medium mb-2">اختر الدورة</label>
        <select
          value={selectedSlug}
          onChange={(e) => setSelectedSlug(e.target.value)}
          className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-15 mb-4"
        >
          {courses.map((c) => (
            <option key={c.slug} value={c.slug} className="bg-bg-default text-text-primary">
              {c.title}
            </option>
          ))}
        </select>

        <Button onClick={handleGenerate} disabled={loading} icon={<Ticket size={16} />}>
          {loading ? 'جاري الإنشاء...' : 'إنشاء كود'}
        </Button>

        {error && <p className="text-error text-sm mt-4">{error}</p>}

        {generatedCode && (
          <div className="mt-6 p-4 bg-bg-secondary rounded-[var(--radius-md)]">
            <p className="text-text-secondary text-sm mb-2">تم إنشاء الكود بنجاح:</p>
            <p className="text-2xl font-bold text-accent text-center tracking-widest" dir="ltr">
              {generatedCode}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
