'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { useAuthState, useSignOut } from 'react-firebase-hooks/auth';
import BurgerMenu from '@/components/layout/burgerMenu';
import EditProfileOverlay from '@/components/layout/EditProfileOverlay';

const mockItineraries = [
  'Japan Trip',
  'Italy 2024',
  'Summer in NYC',
  'Paris Adventure',
  'Hiking in Yosemite',
  'Beach Days',
];

export default function Home() {
  const [user, loading] = useAuthState(auth);
  const [signOut] = useSignOut(auth);
  const router = useRouter();
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/sign-in');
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
    <div className="min-h-screen bg-[#fefaf6] px-4 py-6 font-sans relative">
      {/* Header with Burger Icon */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Itineraries</h1>
        <button
          onClick={() => setIsMenuOpen(true)}
          className="w-10 h-10 bg-blue-400 text-white rounded-md flex flex-col justify-center items-center gap-1"
        >
          <div className="w-6 h-0.5 bg-white" />
          <div className="w-6 h-0.5 bg-white" />
          <div className="w-6 h-0.5 bg-white" />
        </button>
      </div>

      {/* Itinerary Cards */}
      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={() => router.push('/search')}
          className="aspect-square bg-blue-400 rounded-md border-2 border-orange-300 flex items-center justify-center text-white text-4xl font-bold shadow"
        >
          +
        </button>

        {mockItineraries.map((name, index) => (
          <div
            key={index}
            className="aspect-square bg-blue-400 rounded-md border-2 border-orange-300 text-white flex items-center justify-center text-center px-2 shadow"
          >
            <p className="text-sm font-semibold">{name}</p>
          </div>
        ))}
      </div>

      {isMenuOpen && (
        <BurgerMenu
          onClose={() => setIsMenuOpen(false)}
          onEditProfile={() => {
            setIsMenuOpen(false); // hide menu
            setShowEditProfile(true); // show profile editor
          }}
        />
      )}
      {showEditProfile && (
        <EditProfileOverlay
          onClose={() => setShowEditProfile(false)}
          user={user}
        />
      )}
    </div>
  );
}
