'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  useCreateUserWithEmailAndPassword,
  useSendEmailVerification,
} from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useEffect } from 'react';

export default function RegisterPage() {
  const router = useRouter();
  const [createUser] = useCreateUserWithEmailAndPassword(auth);
  const [sendEmailVerification] = useSendEmailVerification(auth);

  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [statusType, setStatusType] = useState(''); // "success" or "error"
  const [user, loadings] = useAuthState(auth);

  useEffect(() => {
    if (!loadings && user) {
      router.push('/');
    }
  }, [user, loadings, router]);

  const handleRegister = async (e) => {
    e.preventDefault();

    if (password.length < 6) {
      setStatusMessage('Password must be at least 6 characters.');
      setStatusType('error');
      return;
    }

    setLoading(true);
    setStatusMessage('Creating account...');
    setStatusType('');

    try {
      const userCred = await createUser(email, password);
      if (userCred) {
        await sendEmailVerification();
        setStatusMessage('Account created! Please verify your email.');
        setStatusType('success');
      } else {
        setStatusMessage('Failed to create account.');
        setStatusType('error');
      }
    } catch (err) {
      console.error(err);
      setStatusMessage('An error occurred during registration.');
      setStatusType('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white px-4">
      <div className="w-full max-w-sm py-12">
        <div className="flex justify-center mb-6">
          <div className="relative h-20 w-40">
            <Image
              src="/google-logo.png"
              alt="Logo"
              fill
              className="object-contain"
              sizes="160px"
            />
          </div>
        </div>

        <h1 className="text-xl font-semibold text-center mb-6">
          Create Your Account
        </h1>

        <form onSubmit={handleRegister}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
            required
            className="w-full mb-3 px-4 py-2 border border-gray-300 rounded-md text-base focus:outline-none focus:ring-2 focus:ring-green-500 disabled:bg-gray-100"
          />
          <input
            type="password"
            placeholder="Password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            required
            className="w-full mb-4 px-4 py-2 border border-gray-300 rounded-md text-base focus:outline-none focus:ring-2 focus:ring-green-500 disabled:bg-gray-100"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-500 hover:bg-green-600 text-white py-2 rounded-md transition disabled:opacity-50"
          >
            {loading ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        {/* Status Message */}
        {statusMessage && (
          <p
            className={`text-center text-sm mt-3 ${
              statusType === 'success'
                ? 'text-green-600'
                : statusType === 'error'
                  ? 'text-red-600'
                  : 'text-gray-600'
            }`}
          >
            {statusMessage}
          </p>
        )}

        <div className="flex items-center my-6">
          <hr className="flex-grow border-gray-300" />
          <span className="px-4 text-gray-500 text-sm">OR</span>
          <hr className="flex-grow border-gray-300" />
        </div>

        <button
          // Add Google sign-in logic here
          className="w-full flex items-center justify-center gap-3 border border-gray-300 py-2 rounded-md hover:bg-gray-50 transition"
        >
          <Image
            src="/google-logo.png"
            alt="Google"
            width={18}
            height={18}
            className="object-contain"
          />
          <span className="text-sm font-medium text-gray-700">
            Sign up with Google
          </span>
        </button>

        <div className="text-center mt-8">
          <button
            onClick={() => router.push('/sign-in')}
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            Already have an account? Log in
          </button>
        </div>
      </div>
    </div>
  );
}
