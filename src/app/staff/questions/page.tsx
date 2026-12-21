'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { addLessonComment, getPendingQuestions, type PendingQuestionDTO } from '@/actions/lesson-comments';

export default function PendingQuestionsPage() {
  const [items, setItems] = useState<PendingQuestionDTO[] | null | undefined>(undefined);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    getPendingQuestions().then(setItems).catch(() => setItems(null));
  }, []);

  const reply = async (q: PendingQuestionDTO) => {
    setBusy(q.id);
    setError('');
    try {
      const res = await addLessonComment(q.courseId, q.courseSlug, q.lessonId, drafts[q.id] || '', q.id);
      if (res.success) setItems((list) => list?.filter((x) => x.id !== q.id));
      else setError(res.error || 'تعذّر إرسال الرد');
    } catch {
      setError('تعذّر إرسال الرد');
    }
    setBusy('');
  };

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8 space-y-4">
      <h1 className="text-2xl font-bold text-text-primary">أسئلة تنتظر الرد{items && ` (${items.length})`}</h1>
      {error && <p role="alert" className="text-error">{error}</p>}
      {items === undefined && <p className="text-text-secondary">جاري التحميل...</p>}
      {items === null && <p className="text-text-secondary">تعذّر تحميل الأسئلة، أو ليست لديك صلاحية.</p>}
      {items?.length === 0 && <p className="text-text-secondary">لا توجد أسئلة تنتظر الرد 🎉</p>}
      {items?.map((q) => (
        <article key={q.id} className="p-4 rounded-[var(--radius-lg)] bg-bg-secondary border border-glass-white-10 space-y-2">
          <p className="text-sm text-text-secondary">{q.userName} · {new Date(q.createdAt).toLocaleDateString('ar-EG')}</p>
          <p className="text-text-primary whitespace-pre-wrap break-words">{q.text}</p>
          <textarea value={drafts[q.id] || ''} onChange={(e) => setDrafts({ ...drafts, [q.id]: e.target.value })} placeholder="اكتب ردك..." rows={2}
            className="w-full p-2 rounded-[var(--radius-md)] bg-bg-secondary border border-glass-white-10" />
          <div className="flex items-center justify-between gap-3">
            <button type="button" disabled={busy === q.id || !drafts[q.id]?.trim()} onClick={() => reply(q)}
              className="px-4 py-2 rounded-full bg-accent text-white font-bold disabled:opacity-50">
              {busy === q.id ? 'جاري الإرسال...' : 'إرسال الرد'}
            </button>
            <Link href={`/courses/${q.courseSlug}/watch?lesson=${q.lessonId}`} className="text-sm text-accent">فتح الدرس</Link>
          </div>
        </article>
      ))}
    </div>
  );
}
