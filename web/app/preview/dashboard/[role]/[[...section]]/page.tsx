import { notFound, redirect } from 'next/navigation';

export default async function PreviewRedirectPage({
  params,
}: {
  params: Promise<{ role: string; section?: string[] }>;
}) {
  const { role, section } = await params;
  if (!['user', 'seller', 'admin'].includes(role)) notFound();
  const suffix = section?.[0] ? '/' + section[0] : '';
  redirect(`/dashboard/${role}${suffix}`);
}
