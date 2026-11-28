'use client';
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import './admin.css';
export function LoginForm({ logo, company }: { logo: string; company: string }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const r = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      window.location.assign('/admin');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in failed');
      setBusy(false);
    }
  }
  return (
    <main className="admin-login">
      <div className="login-brand">
        {logo && (
          <Image
            className="login-logo"
            src={logo}
            alt={company}
            width={140}
            height={140}
            loading="eager"
          />
        )}
        <p className="eyebrow">{company.toUpperCase()}</p>
        <h1>{'A considered collection.\nAn organized business.'}</h1>
        <p>Your website, collections and enquiries. Together in one place.</p>
        <Link href="/">Visit website</Link>
      </div>
      <div className="login-panel">
        <form onSubmit={submit}>
          <p className="eyebrow">CTC ADMINISTRATION</p>
          <h2>Welcome back.</h2>
          <p>Sign in to manage your website.</p>
          <label>
            Email address
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
            />
          </label>
          {error && (
            <p role="alert" className="feedback error">
              {error}
            </p>
          )}
          <button className="button dark" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in securely'}
          </button>
          <p className="login-help">
            Accounts are created by an administrator. Contact your website administrator for access.
          </p>
        </form>
      </div>
    </main>
  );
}
