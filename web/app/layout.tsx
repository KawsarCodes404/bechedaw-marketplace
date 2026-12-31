import type { Metadata } from 'next';
import './globals.css';
import './guide.css';
import './marketplace.css';
import { SiteHeader, SiteFooter, AssistantWidget, Toast } from '../components/site';
export const metadata: Metadata = { title: 'Bechedaw | Community marketplace', description: 'Discover pre-owned goods from your community in Bangladesh.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-scroll-behavior="smooth"><body><SiteHeader />{children}<SiteFooter /><AssistantWidget /><Toast /></body></html>;
}
