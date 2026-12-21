'use client';

import { useEffect, useState, useCallback } from 'react';
import { getQuizForLesson, getMyQuizResult, submitQuizAttempt } from '@/actions/quiz';
import { ListChecks, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import type { QuizForStudent, QuizResult } from '@/types';

export function LessonQuiz({
  lessonId,
  courseId,
  courseSlug,
  enrolled,
}: {
  lessonId: string;
  courseId: string;
  courseSlug: string;
  enrolled: boolean;
}) {
  const [quiz, setQuiz] = useState<QuizForStudent | null>(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [retaking, setRetaking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setResult(null);
    setAnswers({});
    setError('');
    setRetaking(false);

    const q = await getQuizForLesson(lessonId);
    setQuiz(q);

    if (q && enrolled) {
      const existing = await getMyQuizResult(lessonId);
      setResult(existing);
    }

    setLoading(false);
  }, [lessonId, enrolled]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading || !quiz) return null;

  const allAnswered = quiz.questions.every((q) => answers[q._id] !== undefined);

  const handleSelect = (questionId: string, index: number) => {
    if (result && !retaking) return;
    setAnswers((prev) => ({ ...prev, [questionId]: index }));
  };

  const handleSubmit = async () => {
    if (!allAnswered) {
      setError('من فضلك أجب على جميع الأسئلة قبل الإرسال');
      return;
    }
    setError('');
    setSubmitting(true);
    const payload = quiz.questions.map((q) => ({
      questionId: q._id,
      selectedIndex: answers[q._id],
    }));
    const res = await submitQuizAttempt(lessonId, courseId, courseSlug, payload);
    setSubmitting(false);
    if (res.success && res.result) {
      setResult(res.result);
      setRetaking(false);
    } else {
      setError(res.error || 'حدث خطأ أثناء إرسال الإجابات');
    }
  };

  const startRetake = () => {
    setAnswers({});
    setRetaking(true);
  };

  if (!enrolled) {
    return (
      <div className="mt-4 bg-[var(--color-bg-secondary)] border border-glass-white-10 rounded-[var(--radius-lg)] p-4">
        <p className="text-text-primary font-semibold text-sm flex items-center gap-2">
          <ListChecks className="w-4 h-4" />
          هذا الدرس يحتوي على اختبار
        </p>
        <p className="text-text-muted text-xs mt-1">سجل في الدورة لحل الاختبار</p>
      </div>
    );
  }

  const showResultView = !!result && !retaking;

  return (
    <div className="mt-4 bg-[var(--color-bg-secondary)] border border-glass-white-10 rounded-[var(--radius-lg)] p-4 md:p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-text-primary font-bold flex items-center gap-2">
          <ListChecks className="w-5 h-5 text-accent" />
          {quiz.title}
        </h3>
        {showResultView && (
          <button
            onClick={startRetake}
            className="text-xs text-accent hover:underline flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            إعادة الاختبار
          </button>
        )}
      </div>

      {showResultView && (
        <div
          className={`mb-4 p-3 rounded-[var(--radius-md)] text-sm font-semibold flex items-center gap-2 ${
            result!.percentage >= 60
              ? 'bg-success/10 text-success'
              : 'bg-error/10 text-error'
          }`}
        >
          {result!.percentage >= 60 ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 shrink-0" />
          )}
          نتيجتك: {result!.score} من {result!.total} ({result!.percentage}٪)
        </div>
      )}

      <div className="space-y-5">
        {quiz.questions.map((q, qi) => {
          const answerMap = new Map(
            (result?.answers ?? []).map((a) => [a.questionId, a] as const)
          );
          const graded = showResultView ? answerMap.get(q._id) : undefined;
          return (
            <div key={q._id}>
              <p className="text-text-primary text-sm font-medium mb-2">
                {qi + 1}. {q.question}
              </p>
              <div className="space-y-2">
                {q.options.map((opt, oi) => {
                  const selected = showResultView ? graded?.selectedIndex === oi : answers[q._id] === oi;
                  let stateClasses = 'border-glass-white-15 hover:bg-glass-white-6';
                  if (showResultView) {
                    if (selected && graded?.isCorrect) {
                      stateClasses = 'border-success bg-success/10 text-success';
                    } else if (selected && !graded?.isCorrect) {
                      stateClasses = 'border-error bg-error/10 text-error';
                    }
                  } else if (selected) {
                    stateClasses = 'border-accent bg-accent/10 text-accent';
                  }
                  return (
                    <button
                      key={oi}
                      type="button"
                      disabled={showResultView}
                      onClick={() => handleSelect(q._id, oi)}
                      className={`w-full text-right p-2.5 rounded-[var(--radius-md)] border text-sm transition-colors flex items-center justify-between gap-2 ${stateClasses} ${
                        showResultView ? 'cursor-default' : 'cursor-pointer'
                      }`}
                    >
                      <span>{opt}</span>
                      {selected && (
                        showResultView ? (
                          graded?.isCorrect ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 shrink-0" />
                          )
                        ) : (
                          <span className="w-2.5 h-2.5 rounded-full bg-accent shrink-0" />
                        )
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {error && <p className="text-error text-xs mt-3">{error}</p>}

      {!showResultView && (
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="mt-5 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-[var(--radius-md)] bg-accent text-white hover:bg-accent-600 transition-colors disabled:opacity-50"
        >
          {submitting ? 'جاري الإرسال...' : 'إرسال الإجابات'}
        </button>
      )}
    </div>
  );
}
