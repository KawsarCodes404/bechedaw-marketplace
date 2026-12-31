import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AccountForm } from '../../components/auth';

export const metadata: Metadata = {
  title: 'Login | Bechedaw',
  description: 'Sign in to your Bechedaw buyer, seller, or admin account.',
};

export default function Page() {
  return (
    <Suspense fallback={<main className="container page">Loading…</main>}>
      <AccountForm register={false} />
    </Suspense>
  );
}
