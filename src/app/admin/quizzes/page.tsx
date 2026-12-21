'use client';

import { useState, useEffect, useCallback } from 'react';
import { getCoursesFromDB } from '@/actions/course';
import {
  getAllQuizzesFromDB,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  type CreateQuizInput,
  type QuizQuestionInput,
} from '@/actions/quiz';
import { Button } from '@/components/ui';
import { Plus, Pencil, Trash2, X, HelpCircle, ListChecks } from 'lucide-react';
import type { Course, Quiz } from '@/types';

type FormMode = 'idle' | 'add' | 'edit';

function generateId() {
  return Math.random().toString(36).substring(2, 10);
}

function emptyMcQuestion(): QuizQuestionInput {
  return {
    _id: generateId(),
    type: 'mc',
    question: '',
    options: ['', ''],
    correctIndex: 0,
  };
}

function emptyTfQuestion(): QuizQuestionInput {
  return {
    _id: generateId(),
    type: 'tf',
    question: '',
    options: ['صح', 'خطأ'],
    correctIndex: 0,
  };
}

const emptyForm: CreateQuizInput = {
  courseId: '',
  courseSlug: '',
  lessonId: '',
  lessonTitle: '',
  title: '',
  questions: [],
};

export default function AdminQuizzesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<FormMode>('idle');
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<CreateQuizInput>({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    const [coursesData, quizzesData] = await Promise.all([
      getCoursesFromDB({ type: 'all' }),
      getAllQuizzesFromDB(),
    ]);
    setCourses(coursesData);
    setQuizzes(quizzesData);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetForm = () => {
    setForm({ ...emptyForm });
    setSelectedCourseId('');
    setMode('idle');
    setEditId(null);
    setSaveError('');
  };

  const openAdd = () => {
    resetForm();
    setMode('add');
  };

  const openEdit = (quiz: Quiz) => {
    setForm({
      courseId: quiz.courseId,
      courseSlug: quiz.courseSlug,
      lessonId: quiz.lessonId,
      lessonTitle: quiz.lessonTitle,
      title: quiz.title,
      questions: quiz.questions.map((q) => ({
        _id: q._id,
        type: q.type,
        question: q.question,
        options: [...q.options],
        correctIndex: q.correctIndex,
      })),
    });
    setSelectedCourseId(quiz.courseId);
    setEditId(quiz._id);
    setMode('edit');
  };

  // All lessons across every section of the selected course, so the admin can pick which one gets the quiz.
  const selectedCourse = courses.find((c) => c._id === selectedCourseId);
  const lessonsOfSelectedCourse = selectedCourse
    ? selectedCourse.curriculum.flatMap((section) =>
        section.lessons.map((lesson) => ({
          _id: lesson._id,
          title: lesson.title,
          sectionTitle: section.title,
        }))
      )
    : [];

  // Lessons that already have a quiz (excluding the quiz currently being edited) shouldn't be picked again.
  const lessonIdsWithQuiz = new Set(
    quizzes.filter((q) => q._id !== editId).map((q) => q.lessonId)
  );

  const handleCourseChange = (courseId: string) => {
    setSelectedCourseId(courseId);
    const course = courses.find((c) => c._id === courseId);
    setForm((p) => ({
      ...p,
      courseId,
      courseSlug: course?.slug || '',
      lessonId: '',
      lessonTitle: '',
    }));
  };

  const handleLessonChange = (lessonId: string) => {
    const lesson = lessonsOfSelectedCourse.find((l) => l._id === lessonId);
    setForm((p) => ({
      ...p,
      lessonId,
      lessonTitle: lesson?.title || '',
    }));
  };

  const addQuestion = (type: 'mc' | 'tf') => {
    setForm((prev) => ({
      ...prev,
      questions: [...prev.questions, type === 'mc' ? emptyMcQuestion() : emptyTfQuestion()],
    }));
  };

  const updateQuestion = (index: number, field: string, value: unknown) => {
    setForm((prev) => {
      const questions = [...prev.questions];
      questions[index] = { ...questions[index], [field]: value } as QuizQuestionInput;
      return { ...prev, questions };
    });
  };

  const removeQuestion = (index: number) => {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== index),
    }));
  };

  const addOption = (qIndex: number) => {
    setForm((prev) => {
      const questions = [...prev.questions];
      questions[qIndex] = {
        ...questions[qIndex],
        options: [...questions[qIndex].options, ''],
      };
      return { ...prev, questions };
    });
  };

  const updateOption = (qIndex: number, oIndex: number, value: string) => {
    setForm((prev) => {
      const questions = [...prev.questions];
      const options = [...questions[qIndex].options];
      options[oIndex] = value;
      questions[qIndex] = { ...questions[qIndex], options };
      return { ...prev, questions };
    });
  };

  const removeOption = (qIndex: number, oIndex: number) => {
    setForm((prev) => {
      const questions = [...prev.questions];
      const question = questions[qIndex];
      const options = question.options.filter((_, i) => i !== oIndex);
      let correctIndex = question.correctIndex;
      if (correctIndex >= options.length) correctIndex = Math.max(0, options.length - 1);
      questions[qIndex] = { ...question, options, correctIndex };
      return { ...prev, questions };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError('');

    if (!form.lessonId) {
      setSaveError('اختر الدرس المرتبط بالاختبار');
      setSaving(false);
      return;
    }
    if (!form.title.trim()) {
      setSaveError('عنوان الاختبار مطلوب');
      setSaving(false);
      return;
    }
    if (form.questions.length === 0) {
      setSaveError('أضف سؤالًا واحدًا على الأقل');
      setSaving(false);
      return;
    }
    for (const q of form.questions) {
      if (!q.question.trim()) {
        setSaveError('يجب كتابة نص لكل سؤال');
        setSaving(false);
        return;
      }
      if (q.options.some((o) => !o.trim())) {
        setSaveError('يجب ملء كل خيارات السؤال');
        setSaving(false);
        return;
      }
    }

    let result;
    if (mode === 'add') {
      result = await createQuiz(form);
    } else {
      result = await updateQuiz(editId!, form);
    }

    setSaving(false);

    if (result.success) {
      resetForm();
      await loadData();
    } else {
      setSaveError(result.error || 'فشل الحفظ');
    }
  };

  const handleDelete = async (id: string) => {
    const result = await deleteQuiz(id);
    if (result.success) {
      setDeleteConfirm(null);
      await loadData();
    }
  };

  if (mode === 'add' || mode === 'edit') {
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-text-primary">
            {mode === 'add' ? 'إضافة اختبار جديد' : 'تعديل الاختبار'}
          </h1>
          <Button variant="ghost" onClick={resetForm} icon={<X size={16} />}>
            رجوع
          </Button>
        </div>

        <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-6 space-y-6">
          {/* Lesson selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-text-primary font-medium mb-1 text-sm">الدورة *</label>
              <select
                value={selectedCourseId}
                onChange={(e) => handleCourseChange(e.target.value)}
                disabled={mode === 'edit'}
                className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent disabled:opacity-60"
              >
                <option value="">اختر الدورة</option>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-text-primary font-medium mb-1 text-sm">الدرس *</label>
              <select
                value={form.lessonId}
                onChange={(e) => handleLessonChange(e.target.value)}
                disabled={!selectedCourseId || mode === 'edit'}
                className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent disabled:opacity-60"
              >
                <option value="">اختر الدرس</option>
                {lessonsOfSelectedCourse.map((l) => (
                  <option key={l._id} value={l._id} disabled={lessonIdsWithQuiz.has(l._id)}>
                    {l.sectionTitle} — {l.title}
                    {lessonIdsWithQuiz.has(l._id) ? ' (يوجد اختبار بالفعل)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-text-primary font-medium mb-1 text-sm">عنوان الاختبار *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="مثال: اختبار الدرس الأول"
                className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
              />
            </div>
          </div>

          {/* Questions */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-text-primary font-semibold flex items-center gap-2">
                <HelpCircle size={16} />
                الأسئلة ({form.questions.length})
              </h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => addQuestion('mc')}
                  className="text-xs px-2.5 py-1.5 rounded-md border border-glass-white-15 text-accent-text hover:bg-accent/10 transition-colors flex items-center gap-1"
                >
                  <Plus size={13} /> اختيار من متعدد
                </button>
                <button
                  type="button"
                  onClick={() => addQuestion('tf')}
                  className="text-xs px-2.5 py-1.5 rounded-md border border-glass-white-15 text-accent-text hover:bg-accent/10 transition-colors flex items-center gap-1"
                >
                  <Plus size={13} /> صح أو خطأ
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {form.questions.map((q, qi) => (
                <div
                  key={q._id}
                  className="border border-glass-white-15 rounded-[var(--radius-md)] p-4 bg-[var(--color-bg-secondary)]"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-accent-text px-2 py-0.5 rounded bg-accent/10">
                      {q.type === 'mc' ? 'اختيار من متعدد' : 'صح أو خطأ'} — سؤال {qi + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeQuestion(qi)}
                      className="text-error text-xs hover:bg-error/10 rounded p-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="mb-3">
                    <label className="block text-text-secondary text-xs mb-1">نص السؤال</label>
                    <input
                      type="text"
                      value={q.question}
                      onChange={(e) => updateQuestion(qi, 'question', e.target.value)}
                      placeholder="اكتب نص السؤال هنا"
                      className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-text-secondary text-xs mb-1">
                      الخيارات (اختر الإجابة الصحيحة)
                    </label>
                    <div className="space-y-2">
                      {q.options.map((opt, oi) => (
                        <div key={oi} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`correct-${q._id}`}
                            checked={q.correctIndex === oi}
                            onChange={() => updateQuestion(qi, 'correctIndex', oi)}
                            className="accent-accent shrink-0"
                          />
                          <input
                            type="text"
                            value={opt}
                            disabled={q.type === 'tf'}
                            onChange={(e) => updateOption(qi, oi, e.target.value)}
                            placeholder={`خيار ${oi + 1}`}
                            className="flex-1 p-1.5 rounded bg-bg-secondary text-text-primary border border-glass-white-15 text-xs outline-none focus:border-accent disabled:opacity-70"
                          />
                          {q.type === 'mc' && q.options.length > 2 && (
                            <button
                              type="button"
                              onClick={() => removeOption(qi, oi)}
                              className="px-1.5 text-error text-xs hover:bg-error/10 rounded"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    {q.type === 'mc' && (
                      <button
                        type="button"
                        onClick={() => addOption(qi)}
                        className="text-xs text-accent-text hover:underline mt-2"
                      >
                        + إضافة خيار
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {form.questions.length === 0 && (
                <p className="text-text-muted text-sm text-center py-6">
                  لا توجد أسئلة بعد، أضف سؤالًا من الأزرار بالأعلى
                </p>
              )}
            </div>
          </div>

          {saveError && <p className="text-error text-sm">{saveError}</p>}

          <div className="flex gap-3">
            <Button onClick={handleSave} loading={saving}>
              {saving ? 'جاري الحفظ...' : mode === 'add' ? 'إضافة الاختبار' : 'حفظ التغييرات'}
            </Button>
            <Button variant="ghost" onClick={resetForm}>
              إلغاء
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-primary">اختبارات الدروس</h1>
        <Button onClick={openAdd} icon={<Plus size={16} />}>
          إضافة اختبار
        </Button>
      </div>

      {loading ? (
        <p className="text-text-secondary">جاري التحميل...</p>
      ) : quizzes.length === 0 ? (
        <div className="text-center py-12 bg-[var(--color-bg-secondary)] border border-glass-white-10 rounded-[var(--radius-lg)]">
          <ListChecks size={48} className="mx-auto text-text-muted mb-4" />
          <p className="text-text-secondary mb-4">لا توجد اختبارات بعد</p>
          <Button onClick={openAdd} icon={<Plus size={16} />}>
            إضافة أول اختبار
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {quizzes.map((quiz) => {
            const course = courses.find((c) => c._id === quiz.courseId);
            return (
              <div
                key={quiz._id}
                className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-4 flex items-center justify-between gap-4"
              >
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-text-primary truncate">{quiz.title}</h3>
                  <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-text-secondary">
                    <span>{course?.title || 'دورة غير معروفة'}</span>
                    <span>الدرس: {quiz.lessonTitle}</span>
                    <span className="px-1.5 py-0.5 rounded bg-accent/10 text-accent-text">
                      {quiz.questions.length} سؤال
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => openEdit(quiz)}
                    className="inline-flex items-center gap-1 px-2 py-1.5 text-sm text-text-secondary hover:text-accent-text hover:bg-accent/10 rounded-md transition-colors"
                  >
                    <Pencil size={14} />
                    تعديل
                  </button>
                  {deleteConfirm === quiz._id ? (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleDelete(quiz._id)}
                        className="px-2 py-1.5 text-xs bg-[#b91c1c] text-white rounded-md hover:bg-[#991b1b] transition-colors inline-flex items-center gap-1"
                      >
                        <Trash2 size={12} />
                        تأكيد
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(null)}
                        className="px-2 py-1.5 text-xs text-text-secondary hover:bg-glass-white-8 rounded-md transition-colors"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setDeleteConfirm(quiz._id)}
                      className="inline-flex items-center gap-1 px-2 py-1.5 text-sm text-text-secondary hover:text-error hover:bg-error/10 rounded-md transition-colors"
                    >
                      <Trash2 size={14} />
                      حذف
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
