'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, LoaderCircle, ShieldCheck } from 'lucide-react';
import { authClient } from '../lib/auth-client';
import { dashboardPathForRole, isRole } from '../lib/roles';

function safeNext(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return null;
  return value;
}

function validatePassword(password: string): string | null {
  if (password.length < 6) return 'Password must be at least 6 characters.';
  if (!/[A-Z]/.test(password)) return 'Password must include at least one uppercase letter.';
  if (!/[a-z]/.test(password)) return 'Password must include at least one lowercase letter.';
  return null;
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
  const [businessName, setBusinessName] = useState('');
  const [businessDescription, setBusinessDescription] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const hasMinLen = password.length >= 6;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const normalizedEmail = email.trim().toLowerCase();

    if (register && name.trim().length < 2) {
      setError('Enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (register) {
      const pwErr = validatePassword(password);
      if (pwErr) {
        setError(pwErr);
        return;
      }
    } else if (password.length === 0) {
      setError('Enter your password.');
      return;
    }

    setPending(true);
    try {
      if (register) {
        const signUpPayload = {
          name: name.trim(),
          email: normalizedEmail,
          password,
          role: intent === 'sell' ? 'seller' : 'user',
          ...(image.trim() ? { image: image.trim() } : {}),
          ...(intent === 'sell' && businessName.trim() ? { businessName: businessName.trim() } : {}),
          ...(intent === 'sell' && businessDescription.trim()
            ? { businessDescription: businessDescription.trim() }
            : {}),
        };

        const result = await authClient.signUp.email(
          signUpPayload as Parameters<typeof authClient.signUp.email>[0]
        );
        if (result.error) {
          setError(result.error.message || 'Could not create your account. Please try again.');
          setPending(false);
          return;
        }
        window.dispatchEvent(
          new CustomEvent('bechedaw-toast', {
            detail:
              intent === 'sell'
                ? 'Seller account created — awaiting admin approval'
                : 'Account created successfully',
          })
        );
        const destination = nextUrl || (intent === 'sell' ? '/dashboard/seller' : '/dashboard/user');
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
                placeholder={register ? 'Min 6 chars, 1 uppercase, 1 lowercase' : 'Enter your password'}
                minLength={register ? 6 : 1}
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
            {register && (
              <div className="password-rules" aria-live="polite">
                <span className={hasMinLen ? 'rule-ok' : ''}>
                  <CheckCircle2 size={12} /> 6+ characters
                </span>
                <span className={hasUpper ? 'rule-ok' : ''}>
                  <CheckCircle2 size={12} /> 1 uppercase
                </span>
                <span className={hasLower ? 'rule-ok' : ''}>
                  <CheckCircle2 size={12} /> 1 lowercase
                </span>
              </div>
            )}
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
              {intent === 'sell' && (
                <div className="seller-signup-fields">
                  <label>
                    Shop / Business name (optional)
                    <input
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="e.g. Dhaka Vintage Finds"
                    />
                  </label>
                  <label>
                    What will you sell? (optional)
                    <input
                      value={businessDescription}
                      onChange={(e) => setBusinessDescription(e.target.value)}
                      placeholder="Electronics, furniture, books..."
                    />
                  </label>
                </div>
              )}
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
          Buyers, sellers, and admins use this same form. Seller registrations start with pending approval until an admin verifies them.
        </p>
        <div className="role-guide-card">
          <ShieldCheck size={18} />
          <div>
            <strong>Buyer (Active immediately)</strong>
            <small>Browse, save wishlists, pay via SSLCommerz, review delivered orders, or apply to sell.</small>
          </div>
        </div>
        <div className="role-guide-card">
          <ShieldCheck size={18} />
          <div>
            <strong>Seller (Requires admin approval)</strong>
            <small>Create and manage listings, view sales, mark paid orders shipped and delivered.</small>
          </div>
        </div>
        <div className="role-guide-card">
          <ShieldCheck size={18} />
          <div>
            <strong>Admin</strong>
            <small>Approve sellers, moderate listings and reports, manage users, orders, and transactions.</small>
          </div>
        </div>
      </aside>
    </main>
  );
}
