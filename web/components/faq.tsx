'use client';
import { useEffect, useState } from 'react';
import { ChevronDown, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { api } from '../lib/api';
type Faq = { id: string; question: string; answer: string };
export function FaqPage() {
  const [entries,setEntries] = useState<Faq[] | null>(null);
  const [error,setError] = useState(false);
  useEffect(() => {api<Faq[]>('/api/faqs').then(setEntries).catch(() => setError(true));}, []);
  return <main className="container page faq-page"><div className="section-kicker">Marketplace help</div>
    <div className="page-title"><h1>Frequently asked questions</h1><p>Answers about buying, selling and using Bechedaw.</p></div>
    {error ? <p className="empty">The FAQ could not be loaded. Refresh to try again.</p> : !entries ? <p className="empty">Loading questions…</p> :
      <div className="faq-list">{entries.map(entry => <details key={entry.id}><summary>{entry.question}<ChevronDown size={18}/></summary><p>{entry.answer}</p></details>)}</div>}
    <div className="faq-help"><MessageCircle size={20}/><span>Need more help?</span><Link href="/contact">Contact us</Link></div>
  </main>;
}
