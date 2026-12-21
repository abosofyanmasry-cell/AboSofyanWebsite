import { redirect } from 'next/navigation';

// الدردشة مع المدرب أصبحت داخل صفحة الدردشات الموحّدة
export default function DashboardMessagesPage() {
  redirect('/chat?c=trainer');
}
