import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { MaterialIcon, PwaBar } from './SharedUI';

export default function AuthModule() {
  const {
    dbConnected,
    dbLoading,
    signInWithCredentials,
    isOnline,
    canInstall,
    promptInstall,
  } = useApp();

  // Unified Sign In state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleSignIn = async (e) => {
    e.preventDefault();
    if (signingIn) return;
    setLoginError('');
    setSigningIn(true);
    try {
      const result = await signInWithCredentials(loginEmail, loginPassword);
      if (!result?.ok) {
        setLoginError(result?.error || 'Sign in failed.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      {/* Top 2-color orange/navy accent bar */}
      <div className="h-1.5 w-full flex">
        <div className="w-5/12 bg-brand-orange" />
        <div className="w-7/12 bg-primary" />
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left 5-col Navy Hero Panel */}
        <aside className="lg:col-span-5 bg-primary-container text-white hero-stripes p-6 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10 space-y-8">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="h-10 w-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-brand-sky">
                  <MaterialIcon name="track_changes" className="text-[24px]" />
                </span>
                <div>
                  <span className="font-display text-xl font-bold tracking-tight block leading-none">
                    g2r2 folks
                  </span>
                  <span className="text-[11px] text-brand-sky/90 font-medium">
                    SkillTrack Learning Platform
                  </span>
                </div>
              </div>
              <PwaBar isOnline={isOnline} canInstall={canInstall} onInstall={promptInstall} />
            </div>

            <div className="space-y-3 pt-2 lg:pt-8">
              <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight tracking-tight">
                Track real skills, not fixed syllabi.
              </h1>
              <p className="text-sm sm:text-base text-slate-200/90 max-w-md leading-relaxed">
                Join up to two self-directed skill teams, ship practical evidence-backed
                builds, and collaborate through peer meetups and talks.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3 max-w-md">
              <div className="rounded-xl bg-white/10 border border-white/15 p-4 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-brand-sky font-headline font-semibold text-sm">
                  <MaterialIcon name="groups" className="text-[18px]" />
                  Skill Teams
                </div>
                <p className="text-xs text-slate-200 mt-1">
                  Organize cohorts into focused teams with dedicated leads
                </p>
              </div>
              <div className="rounded-xl bg-white/10 border border-white/15 p-4 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-brand-orange font-headline font-semibold text-sm">
                  <MaterialIcon name="rocket_launch" className="text-[18px]" />
                  Self-Directed
                </div>
                <p className="text-xs text-slate-200 mt-1">
                  No compulsory deadlines. Log repos, demos, and achievements
                </p>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-8 pt-5 border-t border-white/15 flex items-center justify-between text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <MaterialIcon name="database" className="text-[16px] text-brand-sky" />
              {dbLoading
                ? 'Connecting to Supabase...'
                : dbConnected
                ? 'Supabase Database Connected'
                : 'Offline / Reconnecting'}
            </span>
            <span className="font-mono">v2.4</span>
          </div>
        </aside>

        {/* Right 7-col Form Panel */}
        <main className="lg:col-span-7 flex items-center justify-center p-5 sm:p-10 bg-surface">
          <div className="w-full max-w-lg space-y-4">
            <div className="rounded-2xl bg-surface-bright border border-outline-variant shadow-subtle p-6 sm:p-8 animate-surface-enter">
              {!forgotOpen ? (
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div>
                    <h2 className="font-headline text-2xl font-bold text-on-surface">
                      Sign In
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-1">
                      Enter your credentials to access your workspace.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-on-surface mb-1">
                      Email / Register No. / Lead ID
                    </label>
                    <input
                      type="text"
                      required
                      value={loginEmail}
                      onChange={(e) => {
                        setLoginEmail(e.target.value);
                        setLoginError('');
                      }}
                      placeholder="name@g2r2.edu, 26PCA101, or lead-1"
                      className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-on-surface">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotOpen(true);
                          setResetSent(false);
                          setResetEmail(loginEmail);
                        }}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showLoginPass ? 'text' : 'password'}
                        required
                        value={loginPassword}
                        onChange={(e) => {
                          setLoginPassword(e.target.value);
                          setLoginError('');
                        }}
                        placeholder="Enter your password"
                        className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPass((s) => !s)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                        aria-label="Toggle password visibility"
                      >
                        <MaterialIcon
                          name={showLoginPass ? 'visibility_off' : 'visibility'}
                          className="text-[18px]"
                        />
                      </button>
                    </div>
                  </div>

                  {loginError && (
                    <div className="rounded-lg bg-error-container text-on-error-container px-3 py-2 text-xs font-medium">
                      {loginError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={signingIn}
                    className="w-full rounded-lg bg-primary text-on-primary py-2.5 px-4 text-sm font-semibold hover:bg-primary-container transition disabled:opacity-60"
                  >
                    {signingIn ? 'Signing in...' : 'Sign In'}
                  </button>
                </form>
              ) : (
                <div className="space-y-3">
                  <h3 className="font-headline text-lg font-bold text-on-surface">
                    Reset Password
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    Enter your account email to receive a reset link.
                  </p>
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="name@g2r2.edu"
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                  />
                  {resetSent && (
                    <p className="text-xs font-semibold text-success">
                      Reset instructions sent to {resetEmail || 'your email'}.
                    </p>
                  )}
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => setForgotOpen(false)}
                      className="text-xs font-semibold text-on-surface-variant hover:text-on-surface"
                    >
                      ← Back to Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => setResetSent(true)}
                      className="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                    >
                      Send Reset Link
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
