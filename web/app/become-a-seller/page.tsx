import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { getServerSession } from '../../lib/session';

export const metadata: Metadata = {
  title: 'Become a Seller | Bechedaw',
  description: 'Apply for a verified seller account on Bechedaw.',
};

export default async function BecomeASellerPage() {
  const user = await getServerSession();
  if (user?.role === 'user') {
    redirect('/dashboard/user/become-seller');
  }
  if (user?.role === 'seller') {
    redirect('/dashboard/seller');
  }
  if (user?.role === 'admin') {
    redirect('/dashboard/admin');
  }

  return (
    <main className="container page info-page">
      <div className="section-kicker">Sell on Bechedaw</div>
      <div className="page-title">
        <h1>Become a verified seller</h1>
        <p>Turn pre-owned goods into someone else’s next favorite find.</p>
      </div>
      <section>
        <h2>How seller verification works</h2>
        <p>
          Register and choose <strong>Sell</strong>, or sign in as a buyer and submit a seller application with your shop details and NID/document reference. Once an admin approves your application, you gain full access to the Seller Dashboard.
        </p>
      </section>
      <div className="detail-actions">
        <Link href="/register" className="button primary">
          Register to sell <ArrowRight size={16} />
        </Link>
        <Link href="/login?next=/dashboard/user/become-seller" className="button outline">
          <ShieldCheck size={16} /> I already have an account
        </Link>
      </div>
    </main>
  );
}
