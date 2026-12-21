import { redirect } from 'next/navigation';

// جروبات الدورات أصبحت داخل صفحة الدردشات الموحّدة
export default function DashboardGroupsPage() {
  redirect('/chat');
}
