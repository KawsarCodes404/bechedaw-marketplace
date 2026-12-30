import { redirect } from 'next/navigation';
import { dashboardPathForRole } from '../../lib/roles';
import { getServerSession } from '../../lib/session';

export default async function DashboardIndexPage() {
  const user = await getServerSession();
  if (!user) {
    redirect('/login');
  }
  redirect(dashboardPathForRole(user.role));
}
