'use client';

import { useState } from 'react';
import { usePlaneTransition } from '@/components/layout/PlaneTransition';
import { FaPlane, FaArrowLeft } from 'react-icons/fa';
import { FiSearch } from 'react-icons/fi';
import { HiChevronRight } from 'react-icons/hi';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import BurgerMenu from '@/components/layout/burgerMenu';
import EditProfileOverlay from '@/components/layout/EditProfileOverlay';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase';
import { Menu } from 'lucide-react';
import { motion } from 'framer-motion';

export default function SearchPage() {
  const [from, setFrom] = useState('New York');
  const [to, setTo] = useState('California');
  const [startDate, setStartDate] = useState('2025-01-05');
  const [endDate, setEndDate] = useState('2025-01-16');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [user] = useAuthState(auth);
  const router = useRouter();

  const { startPlaneTransition } = usePlaneTransition();

  const handleSearch = () => {
    const destinationEncoded = encodeURIComponent(to.trim());
    localStorage.setItem('travelogStartDate', startDate);
    localStorage.setItem('travelogEndDate', endDate);
    startPlaneTransition(`/dashboard/${destinationEncoded}`);
  };

  return (
    <div className="relative min-h-screen bg-[#fefaf6] font-sans overflow-hidden">
      {/* === Top Bar === */}
      <div className="flex justify-between items-center px-4 pt-6">
        <button onClick={() => router.push('/')} className="text-xl text-black">
          <FaArrowLeft />
        </button>
        <button
          onClick={() => setIsMenuOpen(true)}
          className="w-12 h-12 bg-gradient-to-r from-[#3CA1DA] to-[#6EC5F8] text-white rounded-xl flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* === Search Card === */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="flex flex-col items-center justify-start px-4 py-6"
      >
        {/* Header */}
        <div className="w-full max-w-sm rounded-t-[2rem] bg-blue-400 text-white flex items-center justify-between px-4 py-4 relative mt-2">
          <div className="flex items-center gap-3">
            <Image
              src="/Logo.png"
              alt="Travelog Logo"
              width={48}
              height={48}
              className="object-contain rounded-full"
            />
            <h1 className="text-2xl font-bold tracking-wide text-white">
              TRAVELOG
            </h1>
          </div>
        </div>

        {/* Card Body */}
        <div className="relative w-full max-w-sm bg-white rounded-b-[2rem] shadow-md px-6 py-6 space-y-6 -mt-1 z-0">
          <div className="text-center mb-2">
            <h2 className="text-lg font-semibold text-blue-500">
              Flight Search
            </h2>
          </div>

          <div className="absolute -left-3 top-14 w-6 h-6 bg-[#fefaf6] rounded-full z-10" />
          <div className="absolute -right-3 top-14 w-6 h-6 bg-[#fefaf6] rounded-full z-10" />
          <div className="absolute left-3 right-3 top-16 border-t-2 border-dotted border-blue-200 z-10" />

          <div className="mt-10">
            <p className="text-xs font-semibold text-gray-500 mb-1">FROM</p>
            <input
              type="text"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full text-xl font-bold bg-transparent border-gray-300 focus:outline-none focus:border-blue-400"
              placeholder="Enter origin"
            />
          </div>

          <div className="flex items-center justify-center">
            <hr className="flex-grow border-blue-300" />
            <div className="mx-3 bg-blue-400 text-white rounded-full p-3">
              <FaPlane className="w-4 h-4" />
            </div>
            <hr className="flex-grow border-blue-300" />
          </div>

          <div>
            <p className="text-xs font-semibold text-gray-500 mb-1">TO</p>
            <input
              type="text"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full text-xl font-bold bg-transparent border-gray-300 focus:outline-none focus:border-blue-400"
              placeholder="Enter destination"
            />
          </div>

          <div>
            <p className="text-sm text-blue-500 font-semibold mb-2">Dates</p>
            <div className="flex gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-gray-300"
              />
              <HiChevronRight className="text-gray-400 w-20 h-10" />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-gray-300"
              />
            </div>
          </div>

          <motion.button
            onClick={handleSearch}
            className="w-full bg-blue-500 text-white font-bold py-3 rounded-full text-lg relative overflow-hidden"
          >
            Search
          </motion.button>
        </div>
      </motion.div>

      {/* === Overlays === */}
      {isMenuOpen && (
        <BurgerMenu
          onClose={() => setIsMenuOpen(false)}
          onEditProfile={() => {
            setIsMenuOpen(false);
            setShowEditProfile(true);
          }}
        />
      )}

      {showEditProfile && user && (
        <EditProfileOverlay
          onClose={() => setShowEditProfile(false)}
          user={user}
        />
      )}
    </div>
  );
}
