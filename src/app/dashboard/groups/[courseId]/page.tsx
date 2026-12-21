import { redirect } from 'next/navigation';

// رابط جروب الدورة القديم (مثلاً من إيميلات الإشعارات) يفتح الجروب في صفحة الدردشات
export default function DashboardGroupChatPage({ params }: { params: { courseId: string } }) {
  redirect(`/chat?c=group:${params.courseId}`);
}
