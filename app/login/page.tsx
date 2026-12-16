'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Check, KeyRound, Mail, ShieldAlert, UserCheck } from 'lucide-react';
import titleBackdrop from '@/src/assets/images/khmer_title_backdrop_1797322051774.jpg';
import { useAuth } from '@/components/AuthProvider';
import { LanguageToggle, useLanguage } from '@/components/LanguageProvider';
import {
  loginWithEmail,
  registerWithEmail,
  resetPasswordEmail,
  signInWithGoogle,
} from '@/lib/firebase/firebase';
import { ensurePlatformPlayerRecords } from '@/lib/firebase/service';
import { TranslationDict } from '@/lib/i18n/translations';
import { AVATAR_OPTIONS, DEFAULT_AVATAR_URL } from '@/lib/platform/analytics';

type AuthMode = 'login' | 'register' | 'forgot';

function mapAuthError(error: unknown, copy: TranslationDict['login']): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
    return copy.errInvalidCredential;
  }
  if (raw.includes('auth/user-not-found')) {
    return copy.errUserNotFound;
  }
  if (raw.includes('auth/email-already-in-use')) {
    return copy.errEmailInUse;
  }
  if (raw.includes('auth/weak-password')) {
    return copy.errWeakPassword;
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return copy.errOperationNotAllowed;
  }
  if (raw.includes('auth/popup-closed-by-user') || raw.includes('auth/cancelled-popup-request')) {
    return copy.errPopupClosed;
  }
  if (raw.includes('auth/too-many-requests')) {
    return copy.errTooManyRequests;
  }
  return copy.errGenericAuth;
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
  const { locale, t } = useLanguage();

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
      setErrorMsg(mapAuthError(err, t.login));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg(t.login.errMissingCreds);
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
      setErrorMsg(mapAuthError(err, t.login));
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
      setErrorMsg(t.login.errUsernameLength);
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg(t.login.errInvalidEmail);
      return;
    }
    if (password.length < 6) {
      setErrorMsg(t.login.errWeakPassword);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg(t.login.errPasswordMismatch);
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg(t.login.errAcceptTerms);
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
      setErrorMsg(mapAuthError(err, t.login));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg(t.login.errInvalidEmail);
      return;
    }
    setSubmitting(true);
    try {
      await resetPasswordEmail(email);
      setInfoMsg(t.login.resetSentInfo);
    } catch (err) {
      setErrorMsg(mapAuthError(err, t.login));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmedUser = username.trim();
    if (trimmedUser.length < 2 || trimmedUser.length > 32) {
      setErrorMsg(t.login.errUsernameLength);
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg(t.login.errAcceptTerms);
      return;
    }
    setSubmitting(true);
    try {
      await completeOnboarding(trimmedUser, selectedAvatar);
      router.replace(safeNextPath);
    } catch {
      setErrorMsg(t.login.errSaveProfile);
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
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link
            href="/home"
            className="font-display text-2xl font-bold tracking-wider text-amber-400 whitespace-nowrap"
          >
            {t.common.brandTitle}
          </Link>
          <div className="flex items-center gap-3 shrink-0">
            <LanguageToggle />
            <Link
              href="/home"
              className="inline-flex items-center gap-2 text-xs font-semibold text-stone-300 hover:text-amber-300 transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" />
              {t.common.backToHome}
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-5 py-10 sm:px-8">
        <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden border border-stone-800 bg-[#0f1b15] shadow-2xl lg:grid-cols-12">
          {/* Left Identity Panel */}
          <div className="hidden flex-col justify-between border-r border-stone-800 bg-[#0b1410] p-8 lg:col-span-5 lg:flex">
            <div>
              <div className="text-xs font-semibold text-amber-400">{t.login.portalEyebrow}</div>
              <h1
                className={`mt-2 font-display text-3xl sm:text-4xl font-bold text-stone-50 ${
                  locale === 'km' ? 'leading-snug' : 'leading-tight'
                }`}
              >
                {t.login.portalTitle}
              </h1>
              <p className="mt-3 text-xs leading-relaxed text-stone-400">
                {t.login.portalDesc}
              </p>
            </div>

            <div className="space-y-4 border-t border-stone-800 pt-6 text-xs text-stone-300">
              <div>
                <div className="font-semibold text-stone-100">{t.login.benefit1Title}</div>
                <div className="text-stone-400">{t.login.benefit1Desc}</div>
              </div>
              <div>
                <div className="font-semibold text-stone-100">{t.login.benefit2Title}</div>
                <div className="text-stone-400">{t.login.benefit2Desc}</div>
              </div>
              <div>
                <div className="font-semibold text-stone-100">{t.login.benefit3Title}</div>
                <div className="text-stone-400">{t.login.benefit3Desc}</div>
              </div>
            </div>
          </div>

          {/* Right Auth / Onboarding Form */}
          <div className="p-6 sm:p-8 lg:col-span-7">
            {!authReady || (user && !profileReady) ? (
              <div className="py-16 text-center">
                <div className="font-display text-2xl font-bold text-amber-300">
                  {t.login.verifyingSession}
                </div>
                <p className="mt-2 text-xs text-stone-400">
                  {t.login.connectingProfile}
                </p>
              </div>
            ) : user && banned ? (
              <div className="py-8">
                <div className="flex items-center gap-3 text-red-400">
                  <ShieldAlert className="h-7 w-7 shrink-0" />
                  <h2 className="font-display text-3xl font-bold">{t.login.suspendedTitle}</h2>
                </div>
                <p className="mt-3 text-sm text-stone-300 leading-relaxed">
                  {t.login.suspendedBodyPrefix}{' '}
                  <strong className="text-stone-100">{account?.email || user.email}</strong>{' '}
                  {t.login.suspendedBodySuffix}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={signOutUser}
                    className="bg-red-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-red-500 cursor-pointer"
                  >
                    {t.common.signOut}
                  </button>
                  <Link
                    href="/home"
                    className="border border-stone-700 px-5 py-2.5 text-xs font-semibold text-stone-200 hover:border-amber-400"
                  >
                    {t.login.returnHome}
                  </Link>
                </div>
              </div>
            ) : user && needsOnboarding ? (
              <form onSubmit={handleCompleteOnboarding} className="space-y-5">
                <div className="flex items-center gap-2.5">
                  <UserCheck className="h-6 w-6 text-amber-400" />
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-100 leading-snug">
                      {t.login.createProfileTitle}
                    </h2>
                    <p className="text-xs text-stone-400">
                      {t.login.createProfileDesc}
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
                    {t.login.warriorUsername}
                  </label>
                  <input
                    id="onboard-username"
                    type="text"
                    required
                    minLength={2}
                    maxLength={32}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={t.login.usernamePlaceholder}
                    className="mt-1.5 w-full border border-stone-700 bg-[#0a120e] px-3.5 py-2.5 text-sm text-stone-100 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <span className="block text-xs font-semibold text-stone-200">{t.login.selectAvatar}</span>
                  <div className="mt-2 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                    {AVATAR_OPTIONS.map((av) => {
                      const active = selectedAvatar === av.src;
                      return (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => setSelectedAvatar(av.src)}
                          aria-label={`${t.login.chooseAvatar}: ${av.label}`}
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
                  <span>{t.login.termsOnboarding}</span>
                </label>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 bg-amber-500 py-3 font-display text-xl font-bold tracking-wider text-stone-950 hover:bg-amber-400 disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? t.login.savingProfile : t.login.enterGamePlay}
                  </button>
                  <button
                    type="button"
                    onClick={signOutUser}
                    className="border border-stone-700 px-4 py-3 text-xs font-semibold text-stone-300 hover:border-stone-500 cursor-pointer"
                  >
                    {t.common.cancel}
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
                    {t.login.tabSignIn}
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
                    {t.login.tabRegister}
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
                    {t.login.tabReset}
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
                      {t.login.continueWithGoogle}
                    </button>

                    <div className="my-5 flex items-center gap-3 text-xs text-stone-500">
                      <span className="h-px flex-1 bg-stone-800" />
                      <span>{t.login.orEmail}</span>
                      <span className="h-px flex-1 bg-stone-800" />
                    </div>
                  </div>
                )}

                {mode === 'login' && (
                  <form onSubmit={handleEmailLogin} className="space-y-4">
                    <div>
                      <label htmlFor="login-email" className="block text-xs font-semibold text-stone-200">
                        {t.login.emailAddress}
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
                          {t.login.password}
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setMode('forgot');
                            setErrorMsg(null);
                          }}
                          className="text-xs text-amber-400 hover:text-amber-300 cursor-pointer"
                        >
                          {t.login.forgotPassword}
                        </button>
                      </div>
                      <input
                        id="login-password"
                        type="password"
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={t.login.passwordPlaceholder}
                        className="mt-1.5 w-full border border-stone-700 bg-[#0a120e] px-3.5 py-2.5 text-sm text-stone-100 focus:border-amber-400 focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex w-full items-center justify-center gap-2 bg-amber-500 py-3 font-display text-xl font-bold tracking-wider text-stone-950 hover:bg-amber-400 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <Mail className="h-4 w-4" />
                      {submitting ? t.login.signingIn : t.login.signInAndPlay}
                    </button>
                  </form>
                )}

                {mode === 'register' && (
                  <form onSubmit={handleEmailRegister} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="reg-username" className="block text-xs font-semibold text-stone-200">
                          {t.login.warriorUsername}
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
                          {t.login.emailAddress}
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
                          {t.login.password}
                        </label>
                        <input
                          id="reg-password"
                          type="password"
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={t.login.min6Chars}
                          className="mt-1.5 w-full border border-stone-700 bg-[#0a120e] px-3.5 py-2.5 text-sm text-stone-100 focus:border-amber-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="reg-confirm" className="block text-xs font-semibold text-stone-200">
                          {t.login.confirmPassword}
                        </label>
                        <input
                          id="reg-confirm"
                          type="password"
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder={t.login.repeatPassword}
                          className="mt-1.5 w-full border border-stone-700 bg-[#0a120e] px-3.5 py-2.5 text-sm text-stone-100 focus:border-amber-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-stone-200">{t.login.chooseAvatar}</span>
                      <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                        {AVATAR_OPTIONS.map((av) => {
                          const active = selectedAvatar === av.src;
                          return (
                            <button
                              key={av.id}
                              type="button"
                              onClick={() => setSelectedAvatar(av.src)}
                              aria-label={`${t.login.chooseAvatar}: ${av.label}`}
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
                      <span>{t.login.termsRegister}</span>
                    </label>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex w-full items-center justify-center gap-2 bg-amber-500 py-3 font-display text-xl font-bold tracking-wider text-stone-950 hover:bg-amber-400 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {submitting ? t.login.creatingAccount : t.login.createWarriorAccount}
                    </button>
                  </form>
                )}

                {mode === 'forgot' && (
                  <form onSubmit={handleForgotPassword} className="mt-5 space-y-4">
                    <p className="text-xs leading-relaxed text-stone-400">
                      {t.login.resetIntro}
                    </p>
                    <div>
                      <label htmlFor="reset-email" className="block text-xs font-semibold text-stone-200">
                        {t.login.accountEmail}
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
                      {submitting ? t.login.sendingReset : t.login.sendResetEmail}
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
          Loading...
        </div>
      }
    >
      <LoginView />
    </Suspense>
  );
}
