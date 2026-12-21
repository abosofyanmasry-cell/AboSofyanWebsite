'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  getAllUsers,
  getUserEnrollmentsAdmin,
  getUserProgressAdmin,
  detachEnrollment,
  deleteUser,
  enrollUserInCourse,
  type AdminUser,
  type AdminUserSortBy,
  type AdminEnrollment,
  type AdminEnrollmentProgress,
} from '@/actions/admin-users';
import { getCoursesFromDB } from '@/actions/course';
import { Modal } from '@/components/ui';
import { Search, Mail, Phone, Calendar, Settings, X, BookOpen, Plus, Clock, ArrowUpDown } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { ImpersonateButton } from '@/components/features/ImpersonateButton';
import type { Course } from '@/types';

const SORT_OPTIONS: { value: AdminUserSortBy; label: string }[] = [
  { value: 'createdAt', label: 'تاريخ التسجيل (الأحدث)' },
  { value: 'name', label: 'الاسم (أبجدي)' },
  { value: 'phone', label: 'رقم الهاتف' },
  { value: 'completionPercent', label: 'نسبة التقدم في الكورس' },
];

/** يعرض "آخر ظهور" بصيغة نسبية مفهومة (الآن، منذ كذا دقيقة/ساعة...) بدل تاريخ خام */
function formatLastSeen(date?: Date): string {
  if (!date) return 'لم يسجّل الدخول بعد';

  const d = new Date(date);
  const diffMs = Date.now() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return 'الآن';
  if (diffMin < 60) return `منذ ${diffMin} ${diffMin === 1 ? 'دقيقة' : 'دقائق'}`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `منذ ${diffHours} ${diffHours === 1 ? 'ساعة' : 'ساعات'}`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `منذ ${diffDays} ${diffDays === 1 ? 'يوم' : 'أيام'}`;

  return formatDate(d);
}

/** يعتبر المستخدم "متصل الآن" لو آخر نبضة له خلال آخر دقيقتين */
function isOnlineNow(date?: Date): boolean {
  if (!date) return false;
  return Date.now() - new Date(date).getTime() < 2 * 60_000;
}

/** أول حرف من الاسم داخل دائرة، مع نقطة خضراء لو المستخدم متصل الآن */
function UserAvatar({ name, online }: { name: string; online?: boolean }) {
  return (
    <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft-2)] text-sm font-extrabold text-accent-text">
      {(name || '؟').trim().charAt(0)}
      {online && (
        <span className="absolute -bottom-0.5 -end-0.5 h-3 w-3 rounded-full border-2 border-[var(--color-bg-secondary)] bg-success" />
      )}
    </span>
  );
}

/** شريط نسبة الإنجاز */
function PercentBar({ percent }: { percent?: number }) {
  if (percent === undefined) return <span className="text-xs text-text-muted">غير مشترك</span>;
  return (
    <div className="w-full min-w-[96px] max-w-[160px]">
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-text-muted">الإنجاز</span>
        <span className="font-bold text-accent-text">{percent}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-glass)]">
        <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
      </div>
    </div>
  );
}

function SeenLabel({ date }: { date?: Date }) {
  return isOnlineNow(date) ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
      <span className="h-2 w-2 shrink-0 rounded-full bg-success" />
      متصل الآن
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
      <Clock size={13} className="shrink-0" />
      {formatLastSeen(date)}
    </span>
  );
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<AdminUserSortBy>('createdAt');

  // Manage modal state
  const [manageUser, setManageUser] = useState<AdminUser | null>(null);
  const [enrollments, setEnrollments] = useState<AdminEnrollment[]>([]);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(false);
  const [progressByCourse, setProgressByCourse] = useState<Record<string, AdminEnrollmentProgress>>({});
  const [detachConfirm, setDetachConfirm] = useState<string | null>(null);
  const [detachLoading, setDetachLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState('');

  useEffect(() => {
    setLoading(true);
    getAllUsers(sortBy).then((data) => {
      setUsers(data);
      setLoading(false);
    });
  }, [sortBy]);

  const openManage = useCallback(async (user: AdminUser) => {
    setManageUser(user);
    setEnrollmentsLoading(true);
    setDetachConfirm(null);
    setDeleteConfirm(false);
    setSelectedCourseId('');
    setAddError('');
    const [enrData, coursesData] = await Promise.all([
      getUserEnrollmentsAdmin(user._id),
      getCoursesFromDB({ type: 'all' }),
    ]);
    setEnrollments(enrData);
    setAllCourses(coursesData);
    if (coursesData.length > 0) setSelectedCourseId(coursesData[0]._id);
    setEnrollmentsLoading(false);

    // Fetch how far the customer got in each of their courses
    const progress = await getUserProgressAdmin(user._id, enrData);
    setProgressByCourse(progress);
  }, []);

  const closeManage = () => {
    setManageUser(null);
    setEnrollments([]);
    setAllCourses([]);
    setDetachConfirm(null);
    setDeleteConfirm(false);
    setSelectedCourseId('');
    setAddError('');
    setProgressByCourse({});
  };

  const handleDetach = async (courseId: string) => {
    if (!manageUser) return;
    setDetachLoading(true);
    const result = await detachEnrollment(manageUser._id, courseId);
    setDetachLoading(false);
    if (result.success) {
      setDetachConfirm(null);
      setEnrollments((prev) => prev.filter((e) => e.courseId !== courseId));
    }
  };

  const handleDelete = async () => {
    if (!manageUser) return;
    setDeleteLoading(true);
    const result = await deleteUser(manageUser._id);
    setDeleteLoading(false);
    if (result.success) {
      setUsers((prev) => prev.filter((u) => u._id !== manageUser._id));
      closeManage();
    }
  };

  const handleAddCourse = async () => {
    if (!manageUser || !selectedCourseId) return;
    const course = allCourses.find((c) => c._id === selectedCourseId);
    if (!course) return;
    setAddLoading(true);
    setAddError('');
    const result = await enrollUserInCourse(manageUser._id, course._id, course.slug, course.title);
    setAddLoading(false);
    if (result.success) {
      const updated = await getUserEnrollmentsAdmin(manageUser._id);
      setEnrollments(updated);
      const remaining = allCourses.filter((c) => !updated.some((e) => e.courseId === c._id));
      if (remaining.length > 0) setSelectedCourseId(remaining[0]._id);
      else setSelectedCourseId('');
    } else {
      setAddError(result.error || 'حدث خطأ');
    }
  };

  const filtered = search
    ? users.filter((u) => {
        const q = search.toLowerCase().trim();
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.invitationCodes.some((code) => code.toLowerCase().includes(q))
        );
      })
    : users;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-text-primary">المستخدمين</h1>
        {!loading && (
          <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-accent-text">
            {search ? `${filtered.length} من ${users.length}` : users.length}
          </span>
        )}
      </div>

      {/* Search + Sort */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search size={18} className="absolute top-1/2 -translate-y-1/2 right-3 text-text-muted pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث بالاسم أو البريد الإلكتروني أو كود الدخول..."
            className="w-full p-3 pr-10 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-15 focus:border-accent focus:ring-[3px] focus:ring-accent/20 outline-none transition-all text-sm"
          />
        </div>
        <div className="relative sm:w-64">
          <ArrowUpDown size={16} className="absolute top-1/2 -translate-y-1/2 right-3 text-text-muted pointer-events-none" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as AdminUserSortBy)}
            className="w-full p-3 pr-10 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-15 focus:border-accent focus:ring-[3px] focus:ring-accent/20 outline-none transition-all text-sm appearance-none"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>ترتيب حسب: {opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <p className="text-text-secondary">جاري التحميل...</p>
      ) : filtered.length === 0 ? (
        <p className="text-text-secondary">
          {search ? 'لا توجد نتائج للبحث' : 'لا يوجد مستخدمين بعد'}
        </p>
      ) : (
        <>
          {/* ===== شاشات كبيرة: جدول مضغوط (٥ أعمدة بدل ٩) ===== */}
          <div className="hidden overflow-hidden rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] lg:block">
            <table className="w-full table-fixed border-collapse">
              <thead>
                <tr className="border-b border-glass-white-10 bg-glass-white-4">
                  <th className="w-[30%] p-3 text-right text-sm font-semibold text-text-primary">المستخدم</th>
                  <th className="w-[19%] p-3 text-right text-sm font-semibold text-text-primary">الهاتف وكود الدخول</th>
                  <th className="w-[19%] p-3 text-right text-sm font-semibold text-text-primary">التسجيل وآخر ظهور</th>
                  <th className="w-[14%] p-3 text-right text-sm font-semibold text-text-primary">الإنجاز</th>
                  <th className="w-[18%] p-3 text-center text-sm font-semibold text-text-primary">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user) => (
                  <tr key={user._id} className="border-b border-glass-white-6 align-middle transition-colors last:border-b-0 hover:bg-glass-white-4">
                    <td className="p-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <UserAvatar name={user.name} online={isOnlineNow(user.lastSeenAt)} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-text-primary" title={user.name}>{user.name}</p>
                          <p className="flex items-center gap-1 truncate text-xs text-text-muted" title={user.email}>
                            <Mail size={12} className="shrink-0" />
                            <span className="truncate" dir="ltr">{user.email}</span>
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <p className="flex items-center gap-1.5 text-sm text-text-secondary">
                        <Phone size={13} className="shrink-0" />
                        <span dir="ltr">{user.phone || '—'}</span>
                      </p>
                      {user.invitationCodes.length > 0 && (
                        <p className="mt-1 truncate font-mono text-xs text-text-muted" dir="ltr" title={user.invitationCodes.join(', ')}>
                          {user.invitationCodes.join(', ')}
                        </p>
                      )}
                    </td>
                    <td className="p-3">
                      <p className="flex items-center gap-1.5 text-sm text-text-secondary">
                        <Calendar size={13} className="shrink-0" />
                        {formatDate(user.createdAt)}
                      </p>
                      <div className="mt-1"><SeenLabel date={user.lastSeenAt} /></div>
                    </td>
                    <td className="p-3"><PercentBar percent={user.completionPercent} /></td>
                    <td className="p-3">
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          onClick={() => openManage(user)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-1.5 text-sm font-semibold text-accent-text transition-colors hover:bg-[var(--accent-soft-2)]"
                        >
                          <Settings size={14} />
                          إدارة
                        </button>
                        <ImpersonateButton userId={user._id} compact />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ===== موبايل وتابلت: بطاقات ===== */}
          <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
            {filtered.map((user) => (
              <div
                key={user._id}
                className="min-w-0 rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-4"
              >
                <div className="flex items-center gap-3">
                  <UserAvatar name={user.name} online={isOnlineNow(user.lastSeenAt)} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-text-primary">{user.name}</p>
                    <p className="truncate text-xs text-text-muted" dir="ltr" style={{ textAlign: 'right' }}>{user.email}</p>
                  </div>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                  <div className="min-w-0">
                    <dt className="text-text-muted">الهاتف</dt>
                    <dd className="truncate text-sm text-text-secondary" dir="ltr" style={{ textAlign: 'right' }}>{user.phone || '—'}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-text-muted">تاريخ التسجيل</dt>
                    <dd className="truncate text-sm text-text-secondary">{formatDate(user.createdAt)}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-text-muted">آخر ظهور</dt>
                    <dd className="mt-0.5"><SeenLabel date={user.lastSeenAt} /></dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-text-muted">كود الدخول</dt>
                    <dd className="truncate font-mono text-sm text-text-secondary" dir="ltr" style={{ textAlign: 'right' }}>
                      {user.invitationCodes.length > 0 ? user.invitationCodes.join(', ') : '—'}
                    </dd>
                  </div>
                </dl>

                <div className="mt-3">
                  <PercentBar percent={user.completionPercent} />
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-glass-white-10 pt-3">
                  <button
                    onClick={() => openManage(user)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-2 text-sm font-semibold text-accent-text transition-colors hover:bg-[var(--accent-soft-2)]"
                  >
                    <Settings size={14} />
                    إدارة
                  </button>
                  <ImpersonateButton userId={user._id} compact />
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Manage User Modal */}
      <Modal isOpen={!!manageUser} onClose={closeManage} title={manageUser?.name || ''} size="md">
        {manageUser && (
          <div className="space-y-6">
            {/* User Info */}
            <div className="space-y-2 text-sm text-text-secondary">
              <div className="flex items-center gap-2">
                <Mail size={14} />
                <span dir="ltr">{manageUser.email}</span>
              </div>
              {manageUser.phone && (
                <div className="flex items-center gap-2">
                  <Phone size={14} />
                  <span>{manageUser.phone}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Calendar size={14} />
                <span>مسجل منذ {formatDate(manageUser.createdAt)}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock size={14} />
                <span>
                  {isOnlineNow(manageUser.lastSeenAt) ? 'متصل الآن' : `آخر ظهور: ${formatLastSeen(manageUser.lastSeenAt)}`}
                </span>
              </div>
            </div>

            {/* Enrolled Courses */}
            <div>
              <h3 className="text-lg font-semibold text-text-primary mb-3">الدورات المسجل فيها</h3>

              {enrollmentsLoading ? (
                <p className="text-text-secondary text-sm">جاري تحميل الدورات...</p>
              ) : enrollments.length === 0 ? (
                <div className="text-center py-6 bg-[var(--color-bg-secondary)] rounded-md">
                  <BookOpen size={32} className="mx-auto text-text-muted mb-2" />
                  <p className="text-text-secondary text-sm">لا يوجد دورات مسجل فيها</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {enrollments.map((enr) => (
                    <div
                      key={enr.courseId}
                      className="flex items-center justify-between p-3 bg-[var(--color-bg-secondary)] rounded-md border border-glass-white-6"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-text-primary font-medium text-sm truncate">{enr.courseTitle}</p>
                        <p className="text-text-muted text-xs mt-0.5">{enr.courseSlug}</p>
                        {(() => {
                          const p = progressByCourse[enr.courseId];
                          if (!p || p.totalLessons === 0) {
                            return <p className="text-text-muted text-xs mt-1">لا توجد بيانات مشاهدة بعد</p>;
                          }
                          return (
                            <div className="mt-2 max-w-[180px]">
                              <div className="flex items-center justify-between text-xs text-text-muted mb-1">
                                <span>وصل لـ {p.watchedLessons} من {p.totalLessons} محاضرة</span>
                                <span className="font-semibold text-accent">{p.percent}%</span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-[var(--color-surface-glass)] overflow-hidden">
                                <div
                                  className="h-full bg-accent rounded-full transition-all"
                                  style={{ width: `${p.percent}%` }}
                                />
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                      {detachConfirm === enr.courseId ? (
                        <div className="flex items-center gap-1 shrink-0 mr-3">
                          <button
                            onClick={() => handleDetach(enr.courseId)}
                            disabled={detachLoading}
                            className="px-2.5 py-1 text-xs font-semibold bg-[#b91c1c] text-white rounded-md hover:bg-[#991b1b] transition-colors inline-flex items-center gap-1 disabled:opacity-50"
                          >
                            {detachLoading ? '...' : 'تأكيد'}
                          </button>
                          <button
                            onClick={() => setDetachConfirm(null)}
                            className="px-2.5 py-1 text-xs font-semibold text-text-primary hover:bg-glass-white-8 rounded-md transition-colors"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setDetachConfirm(enr.courseId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#b91c1c] dark:text-red-300 hover:bg-error/10 rounded-md transition-colors shrink-0 mr-3"
                        >
                          <X size={12} />
                          فصل
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add Course */}
            <div>
              <h3 className="text-lg font-semibold text-text-primary mb-3">إضافة دورة</h3>
              {allCourses.filter((c) => !enrollments.some((e) => e.courseId === c._id)).length === 0 ? (
                <p className="text-text-secondary text-sm">تم تسجيل الطالب في جميع الدورات</p>
              ) : (
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <select
                      value={selectedCourseId}
                      onChange={(e) => { setSelectedCourseId(e.target.value); setAddError(''); }}
                      className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
                    >
                      {allCourses
                        .filter((c) => !enrollments.some((e) => e.courseId === c._id))
                        .map((c) => (
                          <option key={c._id} value={c._id}>{c.title}</option>
                        ))}
                    </select>
                  </div>
                  <button
                    onClick={handleAddCourse}
                    disabled={addLoading || !selectedCourseId}
                    className="inline-flex items-center gap-1 px-4 py-2 text-sm font-semibold bg-accent-solid text-white rounded-md hover:bg-accent-solid-hover transition-colors disabled:opacity-50"
                  >
                    <Plus size={14} />
                    {addLoading ? '...' : 'إضافة'}
                  </button>
                </div>
              )}
              {addError && <p className="text-error text-xs mt-2">{addError}</p>}
            </div>

            {/* Delete User */}
            <div className="pt-4 border-t border-glass-white-10">
              {deleteConfirm ? (
                <div className="flex items-center justify-center gap-2">
                  <button
                    onClick={handleDelete}
                    disabled={deleteLoading}
                    className="px-4 py-2 text-sm font-semibold bg-[#b91c1c] text-white rounded-md hover:bg-[#991b1b] transition-colors disabled:opacity-50"
                  >
                    {deleteLoading ? 'جاري الحذف...' : 'تأكيد حذف المستخدم'}
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(false)}
                    className="px-4 py-2 text-sm font-semibold text-text-primary hover:bg-glass-white-8 rounded-md transition-colors"
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setDeleteConfirm(true)}
                  className="w-full px-4 py-2 text-sm font-semibold text-[#b91c1c] dark:text-red-300 hover:bg-error/10 rounded-md transition-colors"
                >
                  حذف المستخدم
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
