import { Suspense } from 'react';
import { AccountForm } from '../../components/auth';

export default function Page() {
  return (
    <Suspense fallback={<main className="container page">Loading…</main>}>
      <AccountForm register={false} />
    </Suspense>
  );
}
