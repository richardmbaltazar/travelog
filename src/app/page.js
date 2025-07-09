"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/app/firebase";
import { useAuthState, useSignOut } from "react-firebase-hooks/auth";

export default function Home() {
  const [user, loading] = useAuthState(auth);
  const [signOut] = useSignOut(auth);
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/sign-in");
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-10 bg-[#fefaf6] text-center font-sans">
      <div className="mb-10">
        <h1 className="text-4xl font-bold mb-2">Welcome to</h1>
        <h2 className="text-5xl font-bold text-black mb-6">Travelog!</h2>
        <p className="text-base text-gray-700 leading-relaxed mb-6">
          Where your journey begins<br />
          Discover places, plan adventures<br />
          and capture memories<br />
          All in ONE place.
        </p>
      </div>

      <div className="flex flex-col items-center gap-3">
        <p className="text-sm text-gray-600 mb-1">Ready to explore?</p>
        <button className="bg-blue-400 hover:bg-blue-500 text-black text-xl font-semibold px-8 py-3 rounded-full shadow transition">
          YES
        </button>
      </div>

      <div className="absolute bottom-4 text-xs text-gray-400">
        <p>Logged in as {user.email}</p>
        <button onClick={signOut} className="underline text-red-400">
          Sign out
        </button>
      </div>
    </div>
  );
}
