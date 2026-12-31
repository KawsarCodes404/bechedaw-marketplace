import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AccountForm } from '../../components/auth';

export const metadata: Metadata = {
  title: 'Create Account | Bechedaw',
  description: 'Register on Bechedaw as a buyer or seller.',
};

export default function Page() {
  return (
    <Suspense fallback={<main className="container page">Loading…</main>}>
      <AccountForm register />
    </Suspense>
  );
}
