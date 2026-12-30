'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff, LoaderCircle, ShieldCheck } from 'lucide-react';
import { authClient } from '../lib/auth-client';
import { dashboardPathForRole, isRole } from '../lib/roles';

function safeNext(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return null;
  return value;
}

export function AccountForm({ register }: { register: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const nextUrl = safeNext(params.get('next'));

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [image, setImage] = useState('');
  const [intent, setIntent] = useState<'buy' | 'sell'>('buy');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setPending(true);
    try {
      if (register) {
        const result = await authClient.signUp.email({
          name: name.trim(),
          email: normalizedEmail,
          password,
          ...(image.trim() ? { image: image.trim() } : {}),
        });
        if (result.error) {
          setError(result.error.message || 'Could not create your account. Please try again.');
          setPending(false);
          return;
        }
        window.dispatchEvent(new CustomEvent('bechedaw-toast', { detail: 'Account created' }));
        // Role is server-owned as `user`. Aspiring sellers apply for approval after signing up.
        const destination = nextUrl || (intent === 'sell' ? '/dashboard/user/become-a-seller' : '/dashboard/user');
        router.replace(destination);
        router.refresh();
        return;
      }

      const result = await authClient.signIn.email({
        email: normalizedEmail,
        password,
      });
      if (result.error) {
        setError(
          result.error.code === 'INVALID_EMAIL_OR_PASSWORD'
            ? 'Email or password is incorrect. Try again.'
            : result.error.message || 'Could not sign in. Please try again.'
        );
        setPending(false);
        return;
      }

      const rawRole = (result.data?.user as { role?: unknown } | undefined)?.role;
      const role = isRole(rawRole) ? rawRole : 'user';
      window.dispatchEvent(new CustomEvent('bechedaw-toast', { detail: 'Signed in' }));
      router.replace(nextUrl || dashboardPathForRole(role));
      router.refresh();
    } catch {
      setError('Could not reach the authentication server. Please try again.');
      setPending(false);
    }
  }

  return (
    <main className="container page account-layout">
      <div>
        <div className="section-kicker">Welcome to the community</div>
        <h1>{register ? 'Make yourself at home.' : 'Good to see you again.'}</h1>
        <p>{register ? 'Join the community giving good things a second life.' : 'Log in and pick up where you left off.'}</p>

        <form className="account-form" onSubmit={onSubmit} noValidate>
          {error && (
            <div className="form-alert error" role="alert">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {register && (
            <label>
              Full name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                autoComplete="name"
                required
              />
            </label>
          )}

          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>

          <label>
            Password
            <div className="password-field">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                minLength={8}
                autoComplete={register ? 'new-password' : 'current-password'}
                required
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          {register && (
            <>
              <label>
                Profile image URL (optional)
                <input
                  type="url"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="https://..."
                />
              </label>
              <fieldset>
                <legend>I want to</legend>
                <div className="radio-row">
                  <label>
                    <input
                      type="radio"
                      name="intent"
                      checked={intent === 'buy'}
                      onChange={() => setIntent('buy')}
                    />{' '}
                    Buy
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="intent"
                      checked={intent === 'sell'}
                      onChange={() => setIntent('sell')}
                    />{' '}
                    Sell
                  </label>
                </div>
              </fieldset>
            </>
          )}

          <button className="button primary" disabled={pending}>
            {pending ? <LoaderCircle size={15} className="spin" /> : null}
            {pending ? (register ? 'Creating account…' : 'Logging in…') : register ? 'Create account' : 'Log in'}
            {!pending && <ArrowRight size={15} />}
          </button>
        </form>

        <small>
          {register ? 'Already a member?' : 'New around here?'}{' '}
          <Link href={register ? '/login' : '/register'}>
            {register ? 'Log in' : 'Create an account'}
          </Link>
        </small>
      </div>

      <aside className="demo-panel">
        <div className="section-kicker">Role-based access</div>
        <h2>One sign-in, three roles</h2>
        <p>
          Buyers, approved sellers, and admins use this same form. Access after sign-in is always enforced by your server-side account role.
        </p>
        <div className="role-guide-card">
          <ShieldCheck size={18} />
          <div>
            <strong>Buyer</strong>
            <small>Browse, save wishlists, pay via SSLCommerz, review delivered orders, apply to sell.</small>
          </div>
        </div>
        <div className="role-guide-card">
          <ShieldCheck size={18} />
          <div>
            <strong>Approved Seller</strong>
            <small>Create and manage listings, view sales, mark paid orders shipped.</small>
          </div>
        </div>
        <div className="role-guide-card">
          <ShieldCheck size={18} />
          <div>
            <strong>Admin</strong>
            <small>Approve sellers, moderate listings and reports, manage users, orders, and payments.</small>
          </div>
        </div>
      </aside>
    </main>
  );
}
