'use client';

import Image from 'next/image';
import { useRouter, useParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { FaArrowLeft } from 'react-icons/fa';
import BurgerMenu from '@/components/layout/burgerMenu';
import EditProfileOverlay from '@/components/layout/EditProfileOverlay';
import { auth } from '@/lib/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';

export default function DashboardPage() {
  const router = useRouter();
  const { destination } = useParams();
  const [user] = useAuthState(auth);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  useEffect(() => {
    if (!user) {
      router.push('/');
    }
  }, [user]);

  if (!destination) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-[#fefaf6] font-sans overflow-auto">
      {/* Top Bar */}
      <div className="flex justify-between items-center px-4 pt-4">
        <button onClick={() => router.push('/')} className="text-xl text-black">
          <FaArrowLeft />
        </button>

        <button
          onClick={() => setIsMenuOpen(true)}
          className="w-10 h-10 bg-blue-400 text-white rounded-md flex flex-col justify-center items-center gap-1"
        >
          <div className="w-6 h-0.5 bg-white" />
          <div className="w-6 h-0.5 bg-white" />
          <div className="w-6 h-0.5 bg-white" />
        </button>
      </div>

      {/* Main Content */}
      <div className="flex flex-col items-center px-4 pb-10">
        <h1 className="text-2xl font-bold mt-4 uppercase">
          {decodeURIComponent(destination)}
        </h1>

        {/* Image */}
        <div className="w-full max-w-xs h-40 relative mt-2 rounded overflow-hidden">
          <Image
            src={`/cali.jpg`} // fetch later from backend
            alt={`${destination} image`}
            fill
            className="object-cover"
          />
        </div>

        {/* Description Text */}
        <p className="text-xs text-center text-gray-600 mt-2 px-2">
          {decodeURIComponent(destination)} is wowowowowowowowowowowow
        </p>

        {/* Button Grid with varying sizes but aligned top and bottom */}
        <div className="w-full max-w-xs mt-4 h-[450px] grid grid-cols-2 gap-3">
          {/* Left Column */}
          <div className="flex flex-col justify-between">
            <button className="bg-[#42a5dc] text-white rounded h-[120px]">
              Things to Know
            </button>
            <button className="bg-[#42a5dc] text-white rounded h-[300px]">
              Food
            </button>
          </div>

          {/* Right Column */}
          <div className="flex flex-col justify-between">
            <button className="bg-[#42a5dc] text-white rounded h-[270px]">
              Places to Visit
            </button>
            <button className="bg-[#42a5dc] text-white rounded h-[150px]">
              Map
            </button>
          </div>
        </div>

        {/* Full width Hotels button */}
        <button className="bg-[#42a5dc] text-white py-6 rounded w-full max-w-xs mt-3">
          Hotels
        </button>

        {/* Weather + Date */}
        <div className="mt-4 w-full max-w-xs">
          <div className="bg-[#42a5dc] text-white rounded px-4 py-2 flex items-center justify-between text-sm">
            {/* Left: Weather */}
            <div className="text-left">
              <p className="text-base">Sunny</p>
              <p className="text-2xl font-semibold leading-tight">75°</p>
            </div>

            {/* Divider */}
            <div className="h-10 border-l border-white mx-4" />

            {/* Right: Date + Location */}
            <div className="text-right text-xs leading-tight">
              <p>{today}</p>
              <p className="text-base">{decodeURIComponent(destination)}</p>
            </div>
          </div>
        </div>

        {/* Single Buttons + Two-Column */}
        <div className="w-full max-w-xs mt-3 space-y-3">
          <button className="w-full bg-[#42a5dc] text-white py-2 rounded">
            Transportation
          </button>
          <div className="grid grid-cols-2 gap-3">
            <button className="bg-[#42a5dc] text-white py-2 rounded">
              Prep Essential
            </button>
            <button className="bg-[#42a5dc] text-white py-2 rounded">
              Language Phrases
            </button>
          </div>
        </div>

        {/* Create Plan */}
        <button className="mt-6 bg-[#42a5dc] text-white px-6 py-2 rounded-full">
          Create Plan
        </button>

        {/* Comments Section */}
        <div className="w-full max-w-xs mt-6 space-y-3">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="border border-gray-300 rounded px-3 py-2 bg-white shadow-sm"
            >
              <div className="flex items-center gap-2 mb-1">
                <div className="w-6 h-6 bg-white border-2 border-[#f39c12] rounded-full"></div>
                <span className="font-semibold text-sm">Person {i}</span>
              </div>
              <p className="text-gray-600 text-sm">
                This trip was absolutely amazing. Loved the scenery and food!
              </p>
            </div>
          ))}

          {/* View All Comments Link */}
          <div className="text-center mt-2">
            <button
              onClick={() => router.push('/comments')}
              className="text-blue-500 text-sm underline"
            >
              View All Comments
            </button>
          </div>
        </div>
      </div>

      {/* Menus */}
      {isMenuOpen && (
        <BurgerMenu
          onClose={() => setIsMenuOpen(false)}
          onEditProfile={() => {
            setIsMenuOpen(false);
            setShowEditProfile(true);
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
