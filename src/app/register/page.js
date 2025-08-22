"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  useCreateUserWithEmailAndPassword,
  useSendEmailVerification,
  useSignInWithGoogle,
} from "react-firebase-hooks/auth";
import { auth } from "@/lib/firebase";
import { useAuthState } from "react-firebase-hooks/auth";

export default function RegisterPage() {
  const router = useRouter();
  const [createUser] = useCreateUserWithEmailAndPassword(auth);
  const [sendEmailVerification] = useSendEmailVerification(auth);
  const [signInWithGoogle] = useSignInWithGoogle(auth);

  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [statusType, setStatusType] = useState(""); // "success" | "error" | ""
  const [user, loadings] = useAuthState(auth);

  useEffect(() => {
    if (!loadings && user) router.push("/");
  }, [user, loadings, router]);

  const handleRegister = async (e) => {
    e.preventDefault();

    if (password.length < 6) {
      setStatusMessage("Password must be at least 6 characters.");
      setStatusType("error");
      return;
    }

    setLoading(true);
    setStatusMessage("Creating account...");
    setStatusType("");

    try {
      const userCred = await createUser(email, password);
      if (userCred) {
        await sendEmailVerification();
        setStatusMessage("Account created! Please verify your email.");
        setStatusType("success");
      } else {
        setStatusMessage("Failed to create account.");
        setStatusType("error");
      }
    } catch (err) {
      console.error(err);
      setStatusMessage("An error occurred during registration.");
      setStatusType("error");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setLoading(true);
    setStatusMessage("");
    setStatusType("");
    try {
      const userCred = await signInWithGoogle();
      if (!userCred) {
        setStatusMessage("Google sign up failed.");
        setStatusType("error");
      }
    } catch (err) {
      console.error(err);
      setStatusMessage("Google sign up failed.");
      setStatusType("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[#fafafa] px-4">
      {/* subtle dotted radial pattern background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background-image:radial-gradient(circle_at_2px_2px,rgba(0,0,0,0.04)_1px,transparent_0)] [background-size:40px_40px]"
      />

      <div className="relative w-full max-w-md">
        <div className="bg-white border border-gray-200/70 rounded-2xl p-8 shadow-[0_4px_20px_rgba(0,0,0,0.04)] transition-all duration-300 hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)] hover:-translate-y-0.5">
          {/* Header with your logo */}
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
            <p className="text-[15px] text-gray-500">Create Your Account</p>
          </div>

          {/* Form */}
          <form onSubmit={handleRegister} className="space-y-6">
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
                disabled={loading}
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
                placeholder="Password (min 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                required
                className="w-full h-12 rounded-lg border border-gray-300 bg-white px-4 text-[15px] text-gray-900 placeholder:text-gray-400 outline-none transition-all focus:border-black focus:ring-4 focus:ring-black/5 disabled:bg-gray-100"
              />
            </div>

            {/* Light blue primary */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full h-12 rounded-lg bg-blue-500 text-white font-semibold text-[15px] transition-all hover:bg-blue-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 ${
                loading ? "animate-pulse opacity-90" : "active:translate-y-px"
              }`}
            >
              {loading ? "Creating Account…" : "Register"}
            </button>

            {/* Divider */}
            <div className="relative text-center">
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-gray-200" />
              <span className="relative bg-white px-4 text-sm font-medium text-gray-400">
                or
              </span>
            </div>

            {/* Google Sign up */}
            <button
              type="button"
              onClick={handleGoogleSignUp}
              disabled={loading}
              className="w-full h-12 rounded-lg border border-gray-300 bg-white text-gray-700 text-[15px] font-medium flex items-center justify-center gap-3 transition-all hover:bg-gray-50 hover:-translate-y-0.5 disabled:opacity-60"
            >
              <Image
                src="/google-logo.png"
                alt="Google"
                width={20}
                height={20}
                className="object-contain"
              />
              Sign up with Google
            </button>

            {statusMessage && (
              <p
                className={`text-center text-sm ${
                  statusType === "success"
                    ? "text-emerald-600"
                    : statusType === "error"
                      ? "text-red-600"
                      : "text-gray-600"
                }`}
              >
                {statusMessage}
              </p>
            )}

            {/* Footer */}
            <div className="pt-6 border-t border-gray-200 text-center">
              <p className="text-sm text-gray-500">
                Already have an account?
                <button
                  type="button"
                  onClick={() => router.push("/sign-in")}
                  className="ml-1 font-medium text-black hover:text-gray-800 underline-offset-2 hover:underline"
                >
                  Log in
                </button>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
