import { notFound } from 'next/navigation';
import { DashboardPreview } from '../../../../../components/preview';
export default async function Page({params}: {params: Promise<{role:string; section?:string[]}>}) {
  const {role,section} = await params;
  if (!['user','seller','admin'].includes(role)) notFound();
  return <DashboardPreview role={role} section={section?.[0]}/>;
}
