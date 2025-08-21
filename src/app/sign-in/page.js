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
    if (!loading && user) {
      router.push('/');
    }
  }, [user, loading, router]);

  const [signInUserWithEmailAndPassword] = useSignInWithEmailAndPassword(auth);
  const [signInWithGoogle] = useSignInWithGoogle(auth);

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
        await fetch(`/api/user/`, {
          method: 'POST',
          headers: {
            Authorization: `${await getIdToken()}`,
          },
        });
        setTimeout(() => {
          router.push('/');
        }, 1000);
      } else {
        setStatusMessage('Invalid email or password.');
        setStatusType('error');
      }
    } catch (err) {
      setStatusMessage('Login failed.');
      setStatusType('error');
      console.error(err);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleGoogleLogin = async (e) => {
    e.preventDefault();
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
        setTimeout(() => {
          router.push('/');
        }, 1000);
      } else {
        setStatusMessage('Google login failed.');
        setStatusType('error');
      }
    } catch (err) {
      setStatusMessage('Google login failed.');
      setStatusType('error');
      console.error(err);
    } finally {
      setLoggingIn(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white px-4">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-6">
          <div className="relative h-20 w-40">
            <Image
              src="/logo.png"
              alt="Logo"
              fill
              className="object-contain"
              priority
              sizes="(max-width: 640px) 160px, 100vw"
            />
          </div>
        </div>

        <h1 className="text-xl font-semibold text-center mb-4">
          Login to Your Account
        </h1>

        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loggingIn}
            required
            className="w-full mb-3 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loggingIn}
            required
            className="w-full mb-4 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100"
          />
          <button
            type="submit"
            disabled={loggingIn}
            className="w-full bg-green-500 hover:bg-green-600 text-white py-2 rounded-md transition disabled:opacity-50"
          >
            {loggingIn ? 'Logging in...' : 'Login'}
          </button>
        </form>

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

        <div className="text-center mt-2">
          <button
            onClick={() => router.push('/forgot-password')}
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            Forgot password?
          </button>
        </div>

        <div className="flex items-center my-6">
          <hr className="flex-grow border-gray-300" />
          <span className="px-4 text-gray-500 text-sm">OR</span>
          <hr className="flex-grow border-gray-300" />
        </div>

        <button
          onClick={handleGoogleLogin}
          className="w-full flex items-center justify-center gap-3 border border-gray-300 py-2 rounded-md hover:bg-gray-50 transition"
        >
          <Image
            src="/google-logo.png"
            alt="Google"
            width={20}
            height={20}
            className="object-contain"
          />
          <span className="text-sm font-medium text-gray-700">
            Sign in with Google
          </span>
        </button>

        <div className="text-center mt-6">
          <button
            onClick={() => router.push('/register')}
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            Don&apos;t have an account? Register
          </button>
        </div>
      </div>
    </div>
  );
}
