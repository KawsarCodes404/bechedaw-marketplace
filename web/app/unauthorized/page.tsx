import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Unauthorized Access | Bechedaw',
  description: 'Role-based access restriction notice.',
};

export default function UnauthorizedPage() {
  return (
    <main className="container page payment-result">
      <div className="dashboard-box payment-result-card">
        <span className="result-icon fail">
          <ShieldAlert size={28} />
        </span>
        <h1>Unauthorized access</h1>
        <p>
          You do not have permission to open this page with your current account role. Return to your dashboard or browse public listings.
        </p>
        <div className="detail-actions">
          <Link href="/dashboard" className="button primary">
            Go to my dashboard
          </Link>
          <Link href="/" className="button outline">
            <ArrowLeft size={15} /> Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
