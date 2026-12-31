import { notFound } from 'next/navigation';
import { DashboardClient } from '../../../../components/dashboard';
import { isRole } from '../../../../lib/roles';
import { requireRole } from '../../../../lib/session';

export default async function RoleDashboardPage({
  params,
}: {
  params: Promise<{ role: string; section?: string[] }>;
}) {
  const { role, section } = await params;
  if (!isRole(role)) notFound();

  const user = await requireRole([role]);
  return <DashboardClient role={role} section={section?.[0]} detail={section?.[1]} action={section?.[2]} userName={user.name} />;
}
