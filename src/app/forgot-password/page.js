'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSendPasswordResetEmail } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase';

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [statusType, setStatusType] = useState(''); // 'success' or 'error'
  const router = useRouter();

  const [sendPasswordResetEmail, sending, error] =
    useSendPasswordResetEmail(auth);

  const handleSendCode = async (e) => {
    e.preventDefault();
    try {
      await sendPasswordResetEmail(email);
      setStatusMessage('Reset link sent to your email.');
      setStatusType('success');
    } catch (err) {
      setStatusMessage('Failed to send reset link.');
      setStatusType('error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-12 bg-white text-center">
      <div className="w-full max-w-xs">
        <h1 className="text-2xl font-bold mb-6">Reset Password</h1>

        {statusMessage && (
          <p
            className={`text-sm mb-4 ${
              statusType === 'success' ? 'text-green-600' : 'text-red-600'
            }`}
          >
            {statusMessage}
          </p>
        )}

        {statusType !== 'success' ? (
          <form onSubmit={handleSendCode} className="space-y-4">
            <input
              type="email"
              placeholder="Enter your email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <button
              type="submit"
              disabled={sending}
              className="w-full bg-blue-500 text-white py-2 rounded-lg text-sm font-semibold hover:bg-blue-600 transition"
            >
              {sending ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        ) : (
          <button
            onClick={() => router.push('/sign-in')}
            className="w-full mt-4 bg-blue-500 text-white py-2 rounded-lg text-sm font-semibold hover:bg-blue-600 transition"
          >
            Go Back to Login
          </button>
        )}
      </div>
    </div>
  );
}
