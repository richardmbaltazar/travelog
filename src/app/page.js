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
      

      <div className="absolute bottom-4 text-xs text-gray-400">
        <p>Logged in as {user.email}</p>
        <button onClick={signOut} className="underline text-red-400">
          Sign out
        </button>
      </div>
    </div>
  );
}
