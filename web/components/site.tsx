'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Search,
  Menu,
  X,
  MessageCircle,
  Send,
  LoaderCircle,
  MapPin,
  ShoppingBag,
  ChevronDown,
  LogOut,
} from 'lucide-react';
import { api, price, type Listing } from '../lib/api';
import { authClient } from '../lib/auth-client';
import { dashboardPathForRole, isRole } from '../lib/roles';

const links = [
  ['Home', '/'],
  ['Browse Listings', '/browse'],
  ['Categories', '/categories'],
  ['About Us', '/about'],
  ['Contact', '/contact'],
];

export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Bechedaw home">
      <span className="brand-mark">
        <ShoppingBag size={20} strokeWidth={1.8} />
      </span>
      <span>
        bechedaw<span className="brand-dot">.</span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [menu, setMenu] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [search, setSearch] = useState('');
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const profileButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!profileOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !profileMenuRef.current?.contains(event.target)) {
        setProfileOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setProfileOpen(false);
        profileButtonRef.current?.focus();
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileOpen]);

  const user = session?.user;
  const rawRole = (user as { role?: unknown } | undefined)?.role;
  const role = isRole(rawRole) ? rawRole : 'user';
  const dashboardHref = dashboardPathForRole(role);

  function submit(e: FormEvent) {
    e.preventDefault();
    router.push('/browse' + (search.trim() ? '?q=' + encodeURIComponent(search.trim()) : ''));
    setMenu(false);
  }

  async function handleSignOut() {
    setProfileOpen(false);
    setMenu(false);
    await authClient.signOut();
    window.dispatchEvent(new CustomEvent('bechedaw-toast', { detail: 'Signed out' }));
    router.push('/');
    router.refresh();
  }

  return (
    <header className="site-header">
      <div className="announcement">
        A little change can make a big difference. <Link href="/about">Discover our story</Link> →
      </div>
      <div className="header-inner">
        <Brand />
        <nav className={menu ? 'main-nav open' : 'main-nav'} aria-label="Main navigation">
          {links.map(([label, href]) => (
            <Link
              onClick={() => setMenu(false)}
              key={href}
              href={href}
              className={pathname === href ? 'nav-active' : ''}
            >
              {label}
            </Link>
          ))}
          <div className="mobile-auth">
            {user ? (
              <>
                <Link href={dashboardHref} onClick={() => setMenu(false)}>
                  Dashboard
                </Link>
                <Link href="/wishlist" onClick={() => setMenu(false)}>
                  Saved listings
                </Link>
                <button type="button" className="text-button" onClick={handleSignOut}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setMenu(false)}>
                  Log in
                </Link>
                <Link href="/register" onClick={() => setMenu(false)}>
                  Sign up
                </Link>
                <Link href="/wishlist" onClick={() => setMenu(false)}>
                  Saved listings
                </Link>
              </>
            )}
          </div>
        </nav>
        <form className="header-search" onSubmit={submit}>
          <Search size={16} />
          <input
            aria-label="Search products"
            placeholder="Search finds..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button aria-label="Search" type="submit">
            <ArrowRight size={15} />
          </button>
        </form>
        {user ? (
          <div className="profile-preview-menu" ref={profileMenuRef}>
            <button
              ref={profileButtonRef}
              type="button"
              aria-label="Account menu"
              aria-expanded={profileOpen}
              onClick={() => setProfileOpen((open) => !open)}
            >
              <span>{(user.name || user.email || 'U').charAt(0).toUpperCase()}</span>
              <ChevronDown size={14} />
            </button>
            {profileOpen && (
              <div className="profile-dropdown">
                <div className="profile-dropdown-meta">
                  <strong>{user.name}</strong>
                  <small>{role}</small>
                </div>
                <Link onClick={() => setProfileOpen(false)} href={dashboardHref}>
                  Dashboard
                </Link>
                <Link onClick={() => setProfileOpen(false)} href={`${dashboardHref}/profile`}>
                  Profile settings
                </Link>
                <Link onClick={() => setProfileOpen(false)} href="/wishlist">
                  Saved listings
                </Link>
                {role === 'user' && (
                  <Link onClick={() => setProfileOpen(false)} href="/dashboard/user/become-a-seller">
                    Become a seller
                  </Link>
                )}
                <button type="button" onClick={handleSignOut}>
                  <LogOut size={13} /> Log out
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="header-auth">
            <Link href="/login">Log in</Link>
            <Link href="/register" className="button primary">
              Sign up <ArrowRight size={15} />
            </Link>
          </div>
        )}
        <button
          className="menu-toggle"
          onClick={() => setMenu(!menu)}
          aria-label={menu ? 'Close menu' : 'Open menu'}
          aria-expanded={menu}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const [subscribed, setSubscribed] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  useEffect(() => { setShareUrl(window.location.origin); }, []);
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Brand />
          <p>A community marketplace for giving good things a second life.</p>
          <a className="footer-contact" href="mailto:hello@bechedaw.com">hello@bechedaw.com</a>
          {shareUrl && <div className="footer-social"><a href={`https://x.com/intent/post?url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noreferrer" aria-label="Share Bechedaw on X">𝕏</a><a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noreferrer" aria-label="Share Bechedaw on Facebook">f</a></div>}
        </div>
        <div>
          <h3>Explore</h3>
          {links.slice(1, 3).map(([label, href]) => (
            <Link key={href} href={href}>
              {label}
            </Link>
          ))}
          <Link href="/start-selling">Start selling</Link>
          <Link href="/wishlist">Saved listings</Link>
        </div>
        <div>
          <h3>About</h3>
          <Link href="/about">Our story</Link>
          <Link href="/contact">Contact us</Link>
          <Link href="/faq">FAQs</Link>
          <Link href="/terms">Terms</Link>
        </div>
        <div>
          <h3>A little good in your inbox</h3>
          <p>Marketplace updates</p>
          <form
            className="newsletter"
            onSubmit={(e) => {
              e.preventDefault();
              setSubscribed(true);
            }}
          >
            <input type="email" required placeholder="Your email" aria-label="Newsletter email" />
            <button aria-label="Subscribe">
              <ArrowRight size={18} />
            </button>
          </form>
          {subscribed && <small>Newsletter signup preview. Email delivery is not enabled.</small>}
        </div>
      </div>
      <div className="container footer-bottom">© {new Date().getFullYear()} Bechedaw.com</div>
    </footer>
  );
}

type ChatMessage = { role: 'user' | 'assistant'; text: string; listings?: Listing[]; mode?: string };

export function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [messages, busy, open]);

  async function send(value: string) {
    const text = value.trim();
    if (!text || busy) return;
    const history = messages.map(({ role, text }) => ({ role, text }));
    setMessages((m) => [...m, { role: 'user', text }]);
    setInput('');
    setBusy(true);
    try {
      const result = await api<{ answer: string; listings: Listing[]; mode: string }>('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history }),
      });
      setMessages((m) => [...m, { role: 'assistant', text: result.answer, listings: result.listings, mode: result.mode }]);
    } catch {
      setMessages((m) => [...m, { role: 'assistant', text: 'The assistant could not be reached. Please try again.' }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        className="assistant-launch"
        onClick={() => setOpen(!open)}
        aria-label={open ? 'Close assistant' : 'Open Bechedaw Assistant'}
      >
        {open ? (
          <X size={20} />
        ) : (
          <>
            <MessageCircle size={18} />
            <span>Need a hand?</span>
          </>
        )}
      </button>
      {open && (
        <section className="chat-panel" aria-label="Bechedaw Assistant">
          <div className="chat-heading">
            <MessageCircle size={20} />
            <div>
              <strong>Bechedaw Assistant</strong>
              <small>Find your next good find</small>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close">
              <X size={18} />
            </button>
          </div>
          <div className="chat-body" ref={bodyRef} aria-live="polite">
            <p className="chat-bubble">Tell me what you’re looking for, including your budget or location.</p>
            {messages.length === 0 && (
              <>
                <button className="suggestion" onClick={() => send('Headphones under 5000 in Dhaka')}>
                  Headphones under ৳5,000
                </button>
                <button className="suggestion" onClick={() => send('How do I sell?')}>
                  How do I sell?
                </button>
              </>
            )}
            {messages.map((m, i) => (
              <div key={i} className={'chat-bubble ' + m.role}>
                {m.text}
                {m.listings?.map((l) => (
                  <Link className="chat-result" href={'/listings/' + l._id} onClick={() => setOpen(false)} key={l._id}>
                    {l.title}
                    <span>
                      {price(l.price)} <ArrowUpRight size={14} />
                    </span>
                  </Link>
                ))}
                {m.mode === 'catalog-fallback' && (
                  <small className="chat-note">AI is temporarily unavailable. Showing catalog results.</small>
                )}
              </div>
            ))}
            {busy && <LoaderCircle className="spin" size={18} />}
          </div>
          <Link className="chat-faq-link" href="/faq" onClick={() => setOpen(false)}>
            Browse FAQs <ArrowUpRight size={13} />
          </Link>
          <form
            className="chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
          >
            <input
              maxLength={1000}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about products…"
              aria-label="Message"
            />
            <button disabled={busy || !input.trim()} aria-label="Send">
              <Send size={18} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}

export function Location({ name }: { name: string }) {
  return (
    <span className="location">
      <MapPin size={15} />
      {name}
    </span>
  );
}

export function Toast() {
  const [message, setMessage] = useState('');
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = (event: Event) => {
      setMessage((event as CustomEvent<string>).detail);
      clearTimeout(timer);
      timer = setTimeout(() => setMessage(''), 2600);
    };
    window.addEventListener('bechedaw-toast', show);
    return () => {
      window.removeEventListener('bechedaw-toast', show);
      clearTimeout(timer);
    };
  }, []);
  return message ? (
    <div className="toast" role="status">
      {message}
    </div>
  ) : null;
}
