'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import {
  useSignInWithEmailAndPassword,
  useAuthState,
  useSignInWithGoogle,
} from 'react-firebase-hooks/auth';
import Image from 'next/image';
import { getIdToken } from '@/utils/getIdToken';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusType, setStatusType] = useState('');
  const [user, loading] = useAuthState(auth);

  useEffect(() => {
    if (!loading && user) router.push('/');
  }, [user, loading, router]);

  const [signInUserWithEmailAndPassword] = useSignInWithEmailAndPassword(auth);
  const [signInWithGoogle] = useSignInWithGoogle(auth);

  // shared sync helper
  const syncUserToApi = async () => {
    const token = await getIdToken();
    if (!token) return;
    try {
      await fetch(`/api/user/`, {
        method: 'POST',
        headers: {
          Authorization: `${token}`,
        },
      });
    } catch (_) {}
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoggingIn(true);
    setStatusMessage('');
    setStatusType('');
    try {
      const userCred = await signInUserWithEmailAndPassword(email, password);
      if (userCred) {
        setStatusMessage('Login successful!');
        setStatusType('success');
        await syncUserToApi();
        setTimeout(() => router.push('/'), 600);
      } else {
        setStatusMessage('Invalid email or password.');
        setStatusType('error');
      }
    } catch (err) {
      console.error(err);
      setStatusMessage('Login failed.');
      setStatusType('error');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoggingIn(true);
    setStatusMessage('');
    setStatusType('');
    try {
      const userCred = await signInWithGoogle();
      if (userCred) {
        setStatusMessage('Login successful!');
        setStatusType('success');
        await fetch(`/api/user/`, {
          method: 'POST',
          headers: {
            Authorization: `${await getIdToken()}`,
          },
        });
        setTimeout(() => router.push('/'), 600);
      } else {
        setStatusMessage('Google login failed.');
        setStatusType('error');
      }
    } catch (err) {
      console.error(err);
      setStatusMessage('Google login failed.');
      setStatusType('error');
    } finally {
      setLoggingIn(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[#fafafa]">
      {/* subtle dotted radial pattern background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background-image:radial-gradient(circle_at_2px_2px,rgba(0,0,0,0.04)_1px,transparent_0)] [background-size:40px_40px]"
      />

      <div className="relative w-full max-w-md">
        {/* Card */}
        <div className="bg-white border border-gray-200/70 rounded-2xl p-8 shadow-[0_4px_20px_rgba(0,0,0,0.04)] transition-all duration-300 hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)] hover:-translate-y-0.5">
          {/* Header */}
          <div className="text-center mb-10">
            <div className="relative w-32 h-16 mx-auto mb-2">
              <Image
                src="/logo.png"
                alt="Logo"
                fill
                className="object-contain"
                priority
                sizes="(max-width: 640px) 128px, 100vw"
              />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-gray-900 mb-1">
              Travelog
            </h1>
            <p className="text-[15px] text-gray-500">Ready when you are</p>
          </div>
          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-6">
              <div className="group transition-transform">
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loggingIn}
                  required
                  className="w-full h-12 rounded-lg border border-gray-300 bg-white px-4 text-[15px] text-gray-900 placeholder:text-gray-400 outline-none transition-all focus:border-black focus:ring-4 focus:ring-black/5 disabled:bg-gray-100"
                />
              </div>

              <div className="group transition-transform">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loggingIn}
                  required
                  className="w-full h-12 rounded-lg border border-gray-300 bg-white px-4 text-[15px] text-gray-900 placeholder:text-gray-400 outline-none transition-all focus:border-black focus:ring-4 focus:ring-black/5 disabled:bg-gray-100"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className={`w-full h-12 rounded-lg bg-blue-500 text-white font-semibold text-[15px] transition-all hover:bg-blue-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 ${
                loggingIn ? 'animate-pulse opacity-90' : 'active:translate-y-px'
              }`}
            >
              {loggingIn ? 'Signing in…' : 'Continue'}
            </button>

            <button
              type="button"
              onClick={() => router.push('/forgot-password')}
              className="block w-full text-center text-sm text-gray-500 hover:text-black transition-colors"
            >
              Forgot password?
            </button>

            {/* Divider */}
            <div className="relative text-center my-2">
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-gray-200" />
              <span className="relative bg-white px-4 text-sm font-medium text-gray-400">
                or
              </span>
            </div>

            {/* Google button */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full h-12 rounded-lg border border-gray-300 bg-white text-gray-700 text-[15px] font-medium flex items-center justify-center gap-3 transition-all hover:bg-gray-50 hover:-translate-y-0.5"
            >
              {/* Use your local asset if preferred */}
              <Image
                src="/google-logo.png"
                alt="Google"
                width={20}
                height={20}
                className="object-contain"
              />
              Continue with Google
            </button>

            {statusMessage && (
              <p
                className={`text-center text-sm ${
                  statusType === 'success'
                    ? 'text-emerald-600'
                    : statusType === 'error'
                      ? 'text-red-600'
                      : 'text-gray-600'
                }`}
              >
                {statusMessage}
              </p>
            )}

            {/* Footer */}
            <div className="pt-6 border-t border-gray-200 text-center">
              <p className="text-sm text-gray-500">
                Don&apos;t have an account?
                <button
                  type="button"
                  onClick={() => router.push('/register')}
                  className="ml-1 font-medium text-black hover:text-gray-800 underline-offset-2 hover:underline"
                >
                  Sign up
                </button>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
