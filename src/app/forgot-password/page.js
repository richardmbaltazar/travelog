'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSendPasswordResetEmail } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState(''); // success state email
  const [sendPasswordResetEmail, sending, error] =
    useSendPasswordResetEmail(auth);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    const ok = await sendPasswordResetEmail(email.trim());
    if (ok) setSentTo(email.trim());
  };

  const resetForm = () => {
    setSentTo(null);
    setEmail('');
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[#fafafa] px-4">
      {/* subtle dotted radial pattern */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background-image:radial-gradient(circle_at_2px_2px,rgba(0,0,0,0.04)_1px,transparent_0)] [background-size:40px_40px]"
      />

      <div className="relative w-full max-w-md">
        <div className="text-center bg-white border border-gray-200/70 rounded-2xl p-12 shadow-[0_4px_20px_rgba(0,0,0,0.04)] transition-all duration-300 hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)] hover:-translate-y-0.5 animate-[fadeInUp_0.5s_cubic-bezier(0.4,0,0.2,1)]">
          {!sentTo ? (
            // Default state
            <>
              <div className="mb-8">
                <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-gray-100 text-gray-500 grid place-items-center">
                  {/* lock/mail icon */}
                  <svg
                    viewBox="0 0 24 24"
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                </div>
                <h1 className="text-2xl font-semibold tracking-tight text-gray-900 mb-3">
                  Reset Password
                </h1>
                <p className="mx-auto max-w-xs text-[15px] text-gray-500">
                  Enter your email address and we&apos;ll send you a link to
                  reset your password
                </p>
              </div>

              <form onSubmit={handleSend} className="mb-6">
                <div className="mb-6 text-left">
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Email Address
                  </label>
                  <input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={sending}
                    required
                    className="w-full h-13 rounded-lg border border-gray-300 bg-white px-4 py-3 text-[16px] text-gray-900 placeholder:text-gray-400 outline-none transition-all focus:border-black focus:ring-4 focus:ring-black/5 disabled:bg-gray-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={sending}
                  className={`w-full h-13 rounded-lg bg-blue-500 text-white font-semibold text-[15px] transition-all hover:bg-blue-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 ${
                    sending
                      ? 'animate-pulse opacity-90'
                      : 'active:translate-y-px'
                  } disabled:cursor-not-allowed`}
                >
                  {sending ? 'Sending…' : 'Send Reset Link'}
                </button>

                {error && (
                  <p className="mt-3 text-sm text-red-600">
                    {error.message || 'Failed to send reset link.'}
                  </p>
                )}
              </form>

              <button
                type="button"
                onClick={() => router.push('/sign-in')}
                className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-black transition-colors"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M10 19l-7-7m0 0l7-7m-7 7h18"
                  />
                </svg>
                Back to Sign In
              </button>
            </>
          ) : (
            // Success state
            <>
              <div className="mb-8">
                <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-emerald-100 text-emerald-600 grid place-items-center">
                  <svg
                    viewBox="0 0 24 24"
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <h1 className="text-2xl font-semibold tracking-tight text-gray-900 mb-3">
                  Check Your Email
                </h1>
                <p className="mx-auto max-w-xs text-[15px] text-gray-500">
                  We&apos;ve sent a password reset link to {sentTo}
                </p>
              </div>

              <div className="text-left bg-emerald-50 border border-emerald-200 rounded-lg p-4 mb-6">
                <h3 className="text-emerald-700 text-sm font-semibold mb-1">
                  Reset link sent successfully
                </h3>
                <p className="text-emerald-700 text-[13px] leading-relaxed">
                  If you don&apos;t see the email in your inbox, check your spam
                  folder. The link will expire after some time.
                </p>
              </div>

              <button
                type="button"
                onClick={resetForm}
                className="w-full h-13 rounded-lg bg-blue-500 text-white font-semibold text-[15px] transition-all hover:bg-blue-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 active:translate-y-px"
              >
                Send Another Link
              </button>

              <button
                type="button"
                onClick={() => router.push('/sign-in')}
                className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-black transition-colors"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M10 19l-7-7m0 0l7-7m-7 7h18"
                  />
                </svg>
                Back to Sign In
              </button>
            </>
          )}
        </div>
      </div>

      {/* tiny keyframes for fade in (inline to avoid global css file) */}
      <style jsx global>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
