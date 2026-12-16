'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Check, KeyRound, Mail, ShieldAlert, UserCheck } from 'lucide-react';
import titleBackdrop from '@/src/assets/images/khmer_title_backdrop_1797322051774.jpg';
import { useAuth } from '@/components/AuthProvider';
import {
  loginWithEmail,
  registerWithEmail,
  resetPasswordEmail,
  signInWithGoogle,
} from '@/lib/firebase/firebase';
import { ensurePlatformPlayerRecords } from '@/lib/firebase/service';
import { AVATAR_OPTIONS, DEFAULT_AVATAR_URL } from '@/lib/platform/analytics';

type AuthMode = 'login' | 'register' | 'forgot';

function mapAuthError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (raw.includes('auth/user-not-found')) {
    return 'No player account was found with that email address.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'That email is already registered. Switch to Sign In or reset your password.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Choose a stronger password with at least 6 characters.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email & Password sign-in is not yet enabled in Firebase Console. Sign in with Google or enable Email/Password under Authentication -> Sign-in method.';
  }
  if (raw.includes('auth/popup-closed-by-user') || raw.includes('auth/cancelled-popup-request')) {
    return 'Google sign-in popup was closed before completing.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a moment before trying again.';
  }
  return 'Authentication failed. Please verify your details and try again.';
}

const LoginView: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/game-play';
  const safeNextPath = nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/game-play';

  const {
    authReady,
    profileReady,
    user,
    account,
    banned,
    needsOnboarding,
    completeOnboarding,
    refreshPlayerState,
    signOutUser,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [username, setUsername] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(DEFAULT_AVATAR_URL);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Pre-fill onboarding username from Google profile when needed
  useEffect(() => {
    if (!user || !needsOnboarding || username) return;
    let active = true;
    const suggested = (user.displayName || user.email?.split('@')[0] || 'KhmerRanger').slice(0, 32);
    Promise.resolve().then(() => {
      if (active) setUsername(suggested);
    });
    return () => {
      active = false;
    };
  }, [user, needsOnboarding, username]);

  // Redirect already authenticated, non-banned, onboarded users straight to gameplay
  useEffect(() => {
    if (authReady && profileReady && user && !banned && !needsOnboarding) {
      router.replace(safeNextPath);
    }
  }, [authReady, profileReady, user, banned, needsOnboarding, router, safeNextPath]);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      const cred = await signInWithGoogle();
      if (cred.user) {
        await ensurePlatformPlayerRecords(cred.user, { recordLogin: true });
        await refreshPlayerState();
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Enter both your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const cred = await loginWithEmail(email, password);
      if (cred.user) {
        await ensurePlatformPlayerRecords(cred.user, { recordLogin: true });
        await refreshPlayerState();
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    const trimmedUser = username.trim();
    if (trimmedUser.length < 2 || trimmedUser.length > 32) {
      setErrorMsg('Username must be between 2 and 32 characters.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg('Please agree to the Terms of Play and Privacy Policy to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const cred = await registerWithEmail(email, password, trimmedUser);
      if (cred.user) {
        await ensurePlatformPlayerRecords(cred.user, {
          username: trimmedUser,
          avatar: selectedAvatar,
          acceptedTerms: true,
          recordLogin: true,
        });
        await refreshPlayerState();
        router.replace(safeNextPath);
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Enter the email address associated with your account.');
      return;
    }
    setSubmitting(true);
    try {
      await resetPasswordEmail(email);
      setInfoMsg('Password reset link sent. Check your inbox and spam folder.');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmedUser = username.trim();
    if (trimmedUser.length < 2 || trimmedUser.length > 32) {
      setErrorMsg('Choose a warrior username between 2 and 32 characters.');
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg('Please agree to the Terms of Play and Privacy Policy to continue.');
      return;
    }
    setSubmitting(true);
    try {
      await completeOnboarding(trimmedUser, selectedAvatar);
      router.replace(safeNextPath);
    } catch {
      setErrorMsg('Could not save your warrior profile. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#0a120e] text-stone-100 flex flex-col">
      {/* Subtle Backdrop */}
      <div className="pointer-events-none fixed inset-0">
        <Image
          src={titleBackdrop}
          alt="Khmer Warrior Angkor rainforest background"
          fill
          priority
          referrerPolicy="no-referrer"
          className="object-cover object-right opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#08100c] via-[#0a120e]/92 to-[#0b1510]/85" />
      </div>

      {/* Minimal Header */}
      <header className="relative z-10 border-b border-stone-800/80 bg-[#09110d]/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link
            href="/home"
            className="font-display text-2xl font-bold tracking-wider text-amber-400 whitespace-nowrap"
          >
            KHMER WARRIOR
          </Link>
          <Link
            href="/home"
            className="inline-flex items-center gap-2 text-xs font-semibold text-stone-300 hover:text-amber-300 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-5 py-10 sm:px-8">
        <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden border border-stone-800 bg-[#0f1b15] shadow-2xl lg:grid-cols-12">
          {/* Left Identity Panel */}
          <div className="hidden flex-col justify-between border-r border-stone-800 bg-[#0b1410] p-8 lg:col-span-5 lg:flex">
            <div>
              <div className="text-xs font-semibold text-amber-400">Player Account Portal</div>
              <h1 className="mt-2 font-display text-4xl font-bold leading-tight text-stone-50">
                Save Your Armory &amp; Climb the Rankings
              </h1>
              <p className="mt-3 text-xs leading-relaxed text-stone-400">
                Your mission unlocks, Lv.5 weapon upgrades, Krama outfits, and coin balance stay
                synced automatically across desktop and mobile sessions.
              </p>
            </div>

            <div className="space-y-4 border-t border-stone-800 pt-6 text-xs text-stone-300">
              <div>
                <div className="font-semibold text-stone-100">Persistent Cloud Saves</div>
                <div className="text-stone-400">Resume any mission right where you left off.</div>
              </div>
              <div>
                <div className="font-semibold text-stone-100">Verified Leaderboards</div>
                <div className="text-stone-400">Publish clear times and combat scores globally.</div>
              </div>
              <div>
                <div className="font-semibold text-stone-100">Cross-Device Play</div>
                <div className="text-stone-400">Keyboard controls on PC, auto-landscape touch on mobile.</div>
              </div>
            </div>
          </div>

          {/* Right Auth / Onboarding Form */}
          <div className="p-6 sm:p-8 lg:col-span-7">
            {!authReady || (user && !profileReady) ? (
              <div className="py-16 text-center">
                <div className="font-display text-2xl font-bold text-amber-300">
                  Verifying Session...
                </div>
                <p className="mt-2 text-xs text-stone-400">
                  Connecting to your Khmer Warrior cloud profile.
                </p>
              </div>
            ) : user && banned ? (
              <div className="py-8">
                <div className="flex items-center gap-3 text-red-400">
                  <ShieldAlert className="h-7 w-7 shrink-0" />
                  <h2 className="font-display text-3xl font-bold">Account Suspended</h2>
                </div>
                <p className="mt-3 text-sm text-stone-300 leading-relaxed">
                  The account <strong className="text-stone-100">{account?.email || user.email}</strong>{' '}
                  is currently restricted from accessing Khmer Warrior gameplay. Contact an
                  administrator if you believe this was a mistake.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={signOutUser}
                    className="bg-red-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-red-500 cursor-pointer"
                  >
                    Sign Out
                  </button>
                  <Link
                    href="/home"
                    className="border border-stone-700 px-5 py-2.5 text-xs font-semibold text-stone-200 hover:border-amber-400"
                  >
                    Return Home
                  </Link>
                </div>
              </div>
            ) : user && needsOnboarding ? (
              <form onSubmit={handleCompleteOnboarding} className="space-y-5">
                <div className="flex items-center gap-2.5">
                  <UserCheck className="h-6 w-6 text-amber-400" />
                  <div>
                    <h2 className="font-display text-3xl font-bold text-stone-100">
                      Create Warrior Profile
                    </h2>
                    <p className="text-xs text-stone-400">
                      Choose your public callsign and portrait before deploying.
                    </p>
                  </div>
                </div>

                {errorMsg && (
                  <div role="alert" className="border border-red-500/60 bg-red-950/60 px-3.5 py-2.5 text-xs text-red-200">
                    {errorMsg}
                  </div>
                )}

                <div>
                  <label htmlFor="onboard-username" className="block text-xs font-semibold text-stone-200">
                    Warrior Username
                  </label>
                  <input
                    id="onboard-username"
                    type="text"
                    required
                    minLength={2}
                    maxLength={32}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. AngkorRanger"
                    className="mt-1.5 w-full border border-stone-700 bg-[#0a120e] px-3.5 py-2.5 text-sm text-stone-100 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <span className="block text-xs font-semibold text-stone-200">Select Profile Avatar</span>
                  <div className="mt-2 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                    {AVATAR_OPTIONS.map((av) => {
                      const active = selectedAvatar === av.src;
                      return (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => setSelectedAvatar(av.src)}
                          aria-label={`Choose ${av.label} avatar`}
                          aria-pressed={active}
                          className={`relative overflow-hidden border p-1 transition-colors cursor-pointer ${
                            active
                              ? 'border-amber-400 bg-amber-500/20'
                              : 'border-stone-700 bg-[#0a120e] hover:border-stone-500'
                          }`}
                        >
                          <img
                            src={av.src}
                            alt={av.label}
                            referrerPolicy="no-referrer"
                            className="aspect-square w-full object-cover"
                          />
                          {active && (
                            <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center bg-amber-400 text-stone-950">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-xs text-stone-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-amber-500"
                  />
                  <span>
                    I agree to the Khmer Warrior fair-play Terms and Privacy Policy (profile data is
                    used only for cloud saves and leaderboard rankings).
                  </span>
                </label>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 bg-amber-500 py-3 font-display text-xl font-bold tracking-wider text-stone-950 hover:bg-amber-400 disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? 'Saving Profile...' : 'Enter Game Play'}
                  </button>
                  <button
                    type="button"
                    onClick={signOutUser}
                    className="border border-stone-700 px-4 py-3 text-xs font-semibold text-stone-300 hover:border-stone-500 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div>
                {/* Segmented Mode Tabs */}
                <div className="flex items-center gap-1 border border-stone-800 bg-[#0a120e] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`flex-1 py-2 text-xs font-bold transition-colors cursor-pointer ${
                      mode === 'login'
                        ? 'bg-amber-500 text-stone-950'
                        : 'text-stone-300 hover:text-stone-100'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`flex-1 py-2 text-xs font-bold transition-colors cursor-pointer ${
                      mode === 'register'
                        ? 'bg-amber-500 text-stone-950'
                        : 'text-stone-300 hover:text-stone-100'
                    }`}
                  >
                    Create Account
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`flex-1 py-2 text-xs font-bold transition-colors cursor-pointer ${
                      mode === 'forgot'
                        ? 'bg-amber-500 text-stone-950'
                        : 'text-stone-300 hover:text-stone-100'
                    }`}
                  >
                    Reset Password
                  </button>
                </div>

                {errorMsg && (
                  <div role="alert" className="mt-4 border border-red-500/60 bg-red-950/60 px-3.5 py-2.5 text-xs text-red-200">
                    {errorMsg}
                  </div>
                )}

                {infoMsg && (
                  <div role="status" className="mt-4 border border-emerald-500/60 bg-emerald-950/50 px-3.5 py-2.5 text-xs text-emerald-200">
                    {infoMsg}
                  </div>
                )}

                {/* Primary Google Sign-In Button on Login & Register */}
                {mode !== 'forgot' && (
                  <div className="mt-5">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleGoogleSignIn}
                      className="flex w-full items-center justify-center gap-3 border border-stone-600 bg-stone-100 px-4 py-3 text-sm font-bold text-stone-950 hover:bg-white disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.3a7.18 7.18 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4-3.1Z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
                        />
                      </svg>
                      Continue with Google
                    </button>

                    <div className="my-5 flex items-center gap-3 text-xs text-stone-500">
                      <span className="h-px flex-1 bg-stone-800" />
                      <span>or continue with email</span>
                      <span className="h-px flex-1 bg-stone-800" />
                    </div>
                  </div>
                )}

                {mode === 'login' && (
                  <form onSubmit={handleEmailLogin} className="space-y-4">
                    <div>
                      <label htmlFor="login-email" className="block text-xs font-semibold text-stone-200">
                        Email Address
                      </label>
                      <input
                        id="login-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="warrior@example.com"
                        className="mt-1.5 w-full border border-stone-700 bg-[#0a120e] px-3.5 py-2.5 text-sm text-stone-100 focus:border-amber-400 focus:outline-none"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <label htmlFor="login-password" className="block text-xs font-semibold text-stone-200">
                          Password
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setMode('forgot');
                            setErrorMsg(null);
                          }}
                          className="text-xs text-amber-400 hover:text-amber-300 cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <input
                        id="login-password"
                        type="password"
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="mt-1.5 w-full border border-stone-700 bg-[#0a120e] px-3.5 py-2.5 text-sm text-stone-100 focus:border-amber-400 focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex w-full items-center justify-center gap-2 bg-amber-500 py-3 font-display text-xl font-bold tracking-wider text-stone-950 hover:bg-amber-400 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <Mail className="h-4 w-4" />
                      {submitting ? 'Signing In...' : 'Sign In & Play'}
                    </button>
                  </form>
                )}

                {mode === 'register' && (
                  <form onSubmit={handleEmailRegister} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="reg-username" className="block text-xs font-semibold text-stone-200">
                          Warrior Username
                        </label>
                        <input
                          id="reg-username"
                          type="text"
                          required
                          minLength={2}
                          maxLength={32}
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="AngkorRanger"
                          className="mt-1.5 w-full border border-stone-700 bg-[#0a120e] px-3.5 py-2.5 text-sm text-stone-100 focus:border-amber-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="reg-email" className="block text-xs font-semibold text-stone-200">
                          Email Address
                        </label>
                        <input
                          id="reg-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="warrior@example.com"
                          className="mt-1.5 w-full border border-stone-700 bg-[#0a120e] px-3.5 py-2.5 text-sm text-stone-100 focus:border-amber-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="reg-password" className="block text-xs font-semibold text-stone-200">
                          Password
                        </label>
                        <input
                          id="reg-password"
                          type="password"
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Min. 6 characters"
                          className="mt-1.5 w-full border border-stone-700 bg-[#0a120e] px-3.5 py-2.5 text-sm text-stone-100 focus:border-amber-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="reg-confirm" className="block text-xs font-semibold text-stone-200">
                          Confirm Password
                        </label>
                        <input
                          id="reg-confirm"
                          type="password"
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Repeat password"
                          className="mt-1.5 w-full border border-stone-700 bg-[#0a120e] px-3.5 py-2.5 text-sm text-stone-100 focus:border-amber-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-stone-200">Choose Avatar</span>
                      <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                        {AVATAR_OPTIONS.map((av) => {
                          const active = selectedAvatar === av.src;
                          return (
                            <button
                              key={av.id}
                              type="button"
                              onClick={() => setSelectedAvatar(av.src)}
                              aria-label={`Select ${av.label} avatar`}
                              aria-pressed={active}
                              className={`relative overflow-hidden border p-1 transition-colors cursor-pointer ${
                                active
                                  ? 'border-amber-400 bg-amber-500/20'
                                  : 'border-stone-700 bg-[#0a120e] hover:border-stone-500'
                              }`}
                            >
                              <img
                                src={av.src}
                                alt={av.label}
                                referrerPolicy="no-referrer"
                                className="aspect-square w-full object-cover"
                              />
                              {active && (
                                <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center bg-amber-400 text-stone-950">
                                  <Check className="h-3 w-3" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 text-xs text-stone-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-amber-500"
                      />
                      <span>
                        I agree to the Terms of Play and Privacy Policy for Khmer Warrior cloud
                        profiles and global leaderboards.
                      </span>
                    </label>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex w-full items-center justify-center gap-2 bg-amber-500 py-3 font-display text-xl font-bold tracking-wider text-stone-950 hover:bg-amber-400 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {submitting ? 'Creating Account...' : 'Create Warrior Account'}
                    </button>
                  </form>
                )}

                {mode === 'forgot' && (
                  <form onSubmit={handleForgotPassword} className="mt-5 space-y-4">
                    <p className="text-xs leading-relaxed text-stone-400">
                      Enter the email address linked to your Khmer Warrior account and we will send a
                      secure password reset link.
                    </p>
                    <div>
                      <label htmlFor="reset-email" className="block text-xs font-semibold text-stone-200">
                        Account Email
                      </label>
                      <input
                        id="reset-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="warrior@example.com"
                        className="mt-1.5 w-full border border-stone-700 bg-[#0a120e] px-3.5 py-2.5 text-sm text-stone-100 focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex w-full items-center justify-center gap-2 bg-amber-500 py-3 font-display text-xl font-bold tracking-wider text-stone-950 hover:bg-amber-400 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <KeyRound className="h-4 w-4" />
                      {submitting ? 'Sending Reset Link...' : 'Send Password Reset Email'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0a120e] text-sm text-stone-300">
          Loading authentication...
        </div>
      }
    >
      <LoginView />
    </Suspense>
  );
}
