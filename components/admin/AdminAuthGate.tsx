'use client';

import Link from 'next/link';
import { ArrowLeft, Lock, LogIn, LogOut, ShieldAlert } from 'lucide-react';
import type { User } from 'firebase/auth';

interface AdminAuthGateProps {
  status: 'loading' | 'signed-out' | 'unauthorized';
  user: User | null;
  authError: string | null;
  signingIn: boolean;
  requestedSectionLabel?: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
}

export default function AdminAuthGate({
  status,
  user,
  authError,
  signingIn,
  requestedSectionLabel,
  onSignIn,
  onSignOut,
}: AdminAuthGateProps) {
  return (
    <div className="min-h-screen bg-[#FAF9F7] dark:bg-[#111214] text-[#141518] dark:text-[#F4F4F5] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#61656E] dark:text-[#9CA0A8] hover:text-[#141518] dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Portfolio</span>
          </Link>
          <span className="font-display text-sm font-bold tracking-tight">
            <span>E</span>
            <span className="text-[#E11D2E]">E</span>
            <span className="ml-1.5 font-medium text-[#61656E] dark:text-[#9CA0A8]">
              Admin
            </span>
          </span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] p-7 sm:p-8 shadow-xs">
          {status === 'loading' && (
            <div className="py-6 text-center space-y-3">
              <div className="w-8 h-8 rounded-full border-2 border-[#E6E5E1] dark:border-[#2F333B] border-t-[#141518] dark:border-t-white animate-spin mx-auto" />
              <p className="text-sm text-[#61656E] dark:text-[#9CA0A8]">
                Verifying session...
              </p>
            </div>
          )}

          {status === 'signed-out' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-[#F4F3EF] dark:bg-[#23262C] text-[#141518] dark:text-[#F4F4F5] flex items-center justify-center">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                </div>
                <h1 className="font-display text-2xl font-bold tracking-tight">
                  Portfolio Admin
                </h1>
                <p className="text-sm text-[#61656E] dark:text-[#9CA0A8] leading-relaxed">
                  Sign in with your authorized administrator account to manage
                  portfolio content, projects, messages, and settings.
                </p>
                {requestedSectionLabel && (
                  <p className="text-xs font-medium text-[#4A4E57] dark:text-[#B4B8C0] pt-0.5">
                    After signing in, you&apos;ll go straight to{' '}
                    <span className="text-[#141518] dark:text-white font-semibold">
                      {requestedSectionLabel}
                    </span>
                    .
                  </p>
                )}
              </div>

              {authError && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
                >
                  {authError}
                </div>
              )}

              <button
                type="button"
                disabled={signingIn}
                onClick={onSignIn}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#141518] hover:bg-[#26282E] dark:bg-[#F4F4F5] dark:text-[#141518] dark:hover:bg-white disabled:opacity-60 text-white px-5 py-3 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141518] dark:focus-visible:ring-white focus-visible:ring-offset-2"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>
                  {signingIn ? 'Signing in...' : 'Sign in with Google'}
                </span>
              </button>

              <p className="text-[11px] text-[#7A7E87] dark:text-[#8E939D] leading-relaxed">
                Access is restricted to verified admin accounts enforced by
                database security rules.
              </p>
            </div>
          )}

          {status === 'unauthorized' && (
            <div className="space-y-5">
              <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h1 className="font-display text-xl font-bold tracking-tight">
                  Access Denied
                </h1>
                <p className="text-sm text-[#61656E] dark:text-[#9CA0A8] leading-relaxed">
                  The signed-in account{' '}
                  <span className="font-medium text-[#141518] dark:text-white">
                    {user?.email ?? 'Unknown user'}
                  </span>{' '}
                  does not have administrator privileges for this portfolio.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#141518] hover:bg-[#26282E] dark:bg-[#F4F4F5] dark:text-[#141518] text-white px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E0DB] dark:border-[#2E323A] px-4 py-2.5 text-sm font-medium text-[#3B3E45] dark:text-[#D4D6DC] hover:bg-[#F5F4F0] dark:hover:bg-[#23262C] transition-colors"
                >
                  <span>Return to Public Site</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
