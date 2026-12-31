'use client';

import Link from 'next/link';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="container page info-page"><div className="page-title"><h1>Something went wrong</h1><p>This page couldn’t be displayed. Try again or return to the marketplace.</p></div>
    <div className="detail-actions"><button className="button primary" onClick={reset}>Try again</button><Link className="button outline" href="/">Return home</Link></div>
  </main>;
}
