'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  X,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { BlipLogo } from '@/components/brand/BlipLogo';
import { cn } from '@/lib/utils';

type AuthMode = 'signin' | 'signup' | 'forgot';

export function AuthModal() {
  const {
    isAuthModalOpen,
    closeAuthModal,
    signInWithSupabase,
    signUpWithSupabase,
    resendConfirmationEmail,
    sendPasswordReset,
    supabaseReady,
  } = useBlip();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  if (!isAuthModalOpen) return null;

  const resetMessages = () => {
    setError(null);
    setNotice(null);
    setNeedsConfirm(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        const res = await signInWithSupabase(email, password);
        if (res.error) {
          setError(res.error);
          if (res.needsEmailConfirmation) {
            setNeedsConfirm(true);
          }
        }
      } else if (mode === 'signup') {
        const res = await signUpWithSupabase(
          email,
          password,
          displayName,
          username
        );
        if (res.error) {
          setError(res.error);
        } else if (res.needsEmailConfirmation) {
          setNeedsConfirm(true);
          setNotice(
            `Account created! We sent a verification link to ${email.trim().toLowerCase()}. Open that link first, or disable "Confirm email" in Supabase Authentication settings.`
          );
        }
      } else {
        const res = await sendPasswordReset(email);
        if (res.error) {
          setError(res.error);
        } else {
          setNotice(
            `Password reset instructions sent to ${email.trim().toLowerCase()}.`
          );
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!email.trim()) {
      setError('Enter your email address first.');
      return;
    }
    setResending(true);
    setError(null);
    try {
      const res = await resendConfirmationEmail(email);
      if (res.error) {
        setError(res.error);
      } else {
        setNotice(
          `Confirmation email resent to ${email.trim().toLowerCase()}. Check your inbox or spam folder.`
        );
      }
    } finally {
      setResending(false);
    }
  };

  const isInvalidCreds =
    error?.toLowerCase().includes('invalid login credentials') ?? false;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={closeAuthModal}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-violet-500/25 bg-white dark:bg-[#0e0e18] p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between">
          <BlipLogo variant="full" size="sm" />
          <button
            type="button"
            onClick={closeAuthModal}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
            aria-label="Close sign in dialog"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            {mode === 'signin'
              ? 'Sign in to BLIP'
              : mode === 'signup'
                ? 'Create your BLIP account'
                : 'Reset your password'}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {supabaseReady
              ? 'Sync your profile, posts, Worlds, and media directly with Supabase.'
              : 'Waiting for Supabase environment configuration before connecting.'}
          </p>
        </div>

        {!supabaseReady ? (
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Supabase environment keys are not loaded yet</p>
              <p className="text-amber-700/90 dark:text-amber-200/80 leading-relaxed">
                Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in AI Studio
                Secrets (or <code className="font-mono">.env.local</code>), then restart the dev
                server.
              </p>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.05]">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              resetMessages();
            }}
            className={cn(
              'py-2 rounded-lg text-xs font-semibold transition-colors',
              mode === 'signin' || mode === 'forgot'
                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            )}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              resetMessages();
            }}
            className={cn(
              'py-2 rounded-lg text-xs font-semibold transition-colors',
              mode === 'signup'
                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            )}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'signup' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Display Name
                </label>
                <div className="relative">
                  <User
                    className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#151524] pl-8 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) =>
                    setUsername(
                      e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '')
                    )
                  }
                  placeholder="alexrivera"
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#151524] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Email
            </label>
            <div className="relative">
              <Mail
                className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#151524] pl-9 pr-3 py-2.5 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>

          {mode !== 'forgot' ? (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Password
                </label>
                {mode === 'signin' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      resetMessages();
                    }}
                    className="text-[11px] font-medium text-violet-600 dark:text-violet-400 hover:underline"
                  >
                    Forgot password?
                  </button>
                ) : null}
              </div>
              <div className="relative">
                <Lock
                  className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={
                    mode === 'signin' ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#151524] pl-9 pr-10 py-2.5 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  resetMessages();
                }}
                className="text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline"
              >
                Back to Sign In
              </button>
            </div>
          )}

          {error ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-600 dark:text-rose-300 space-y-2">
              <p>{error}</p>
              {isInvalidCreds ? (
                <p className="text-[11px] text-rose-700/80 dark:text-rose-200/80">
                  Haven&apos;t registered yet? Switch to{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      resetMessages();
                    }}
                    className="font-semibold underline"
                  >
                    Create Account
                  </button>{' '}
                  first.
                </p>
              ) : null}
              {needsConfirm ? (
                <button
                  type="button"
                  onClick={handleResendConfirmation}
                  disabled={resending}
                  className="inline-flex items-center rounded-lg bg-rose-500/20 px-2.5 py-1 text-[11px] font-semibold hover:bg-rose-500/30 disabled:opacity-50"
                >
                  {resending ? 'Sending...' : 'Resend confirmation email'}
                </button>
              ) : null}
            </div>
          ) : null}

          {notice ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-700 dark:text-emerald-300 space-y-2">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">{notice}</p>
              </div>
              {needsConfirm ? (
                <button
                  type="button"
                  onClick={handleResendConfirmation}
                  disabled={resending}
                  className="inline-flex items-center rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold hover:bg-emerald-500/30 disabled:opacity-50"
                >
                  {resending ? 'Sending...' : 'Resend confirmation email'}
                </button>
              ) : null}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting || !supabaseReady}
            className="w-full rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-sky-500 px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-45 transition-all"
          >
            {submitting
              ? 'Connecting...'
              : mode === 'signin'
                ? 'Sign In'
                : mode === 'signup'
                  ? 'Create Account'
                  : 'Send Reset Link'}
          </button>
        </form>
      </div>
    </div>
  );
}
