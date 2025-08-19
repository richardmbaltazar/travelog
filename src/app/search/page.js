'use client';

import { useState } from 'react';
import { usePlaneTransition } from '@/components/layout/PlaneTransition';
import { FaPlane, FaArrowLeft } from 'react-icons/fa';
import { HiChevronRight } from 'react-icons/hi';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import BurgerMenu from '@/components/layout/burgerMenu';
import EditProfileOverlay from '@/components/layout/EditProfileOverlay';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase';
import { Menu } from 'lucide-react';
import { motion } from 'framer-motion';

const brandBlue = '#4EB6E9';

// Mount a loader outside React so it persists across route change/transition
function showGlobalLoader() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('global-loading')) return;

  const el = document.createElement('div');
  el.id = 'global-loading';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.style.cssText = `
    position: fixed; inset: 0; z-index: 2147483647;
    background: rgba(255,255,255,0.9);
    -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px);
    display: flex; align-items: center; justify-content: center;
  `;

  const spinner = document.createElement('div');
  spinner.style.cssText = `
    width: 48px; height: 48px; border-radius: 9999px;
    border: 4px solid ${brandBlue}33; border-top-color: ${brandBlue};
    animation: global-spin 0.9s linear infinite;
  `;

  const style = document.createElement('style');
  style.innerHTML = `
    @keyframes global-spin { to { transform: rotate(360deg); } }
  `;

  el.appendChild(style);
  el.appendChild(spinner);
  document.body.appendChild(el);
}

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

    // Paint global loader first, then start the plane transition on next frame
    showGlobalLoader();
    requestAnimationFrame(() => {
      startPlaneTransition(`/dashboard/${destinationEncoded}`);
    });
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
          className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
          style={{ backgroundColor: brandBlue, color: 'white' }}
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
        <div
          className="w-full max-w-sm rounded-t-[2rem] text-white flex items-center justify-between px-4 py-4 relative mt-2"
          style={{ backgroundColor: brandBlue }}
        >
          <div className="flex items-center gap-3">
            <Image
              src="/logo.png"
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
            <h2 className="text-lg font-semibold" style={{ color: brandBlue }}>
              Flight Search
            </h2>
          </div>

          {/* Ticket notches + dotted line */}
          <div className="absolute -left-3 top-14 w-6 h-6 bg-[#fefaf6] rounded-full z-10" />
          <div className="absolute -right-3 top-14 w-6 h-6 bg-[#fefaf6] rounded-full z-10" />
          <div
            className="absolute left-3 right-3 top-16 border-t-2 border-dotted z-10"
            style={{ borderColor: `${brandBlue}4D` }}
          />

          {/* From */}
          <div className="mt-10">
            <p className="text-xs font-semibold text-gray-500 mb-1">FROM</p>
            <input
              type="text"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full text-xl font-bold bg-transparent focus:outline-none"
              placeholder="Enter origin"
            />
          </div>

          {/* Plane divider */}
          <div className="flex items-center justify-center">
            <hr
              className="flex-grow"
              style={{ borderColor: `${brandBlue}80`, borderWidth: 1 }}
            />
            <div
              className="mx-3 text-white rounded-full p-3"
              style={{ backgroundColor: brandBlue }}
            >
              <FaPlane className="w-4 h-4" />
            </div>
            <hr
              className="flex-grow"
              style={{ borderColor: `${brandBlue}80`, borderWidth: 1 }}
            />
          </div>

          {/* To */}
          <div>
            <p className="text-xs font-semibold text-gray-500 mb-1">TO</p>
            <input
              type="text"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full text-xl font-bold bg-transparent focus:outline-none"
              placeholder="Enter destination"
            />
          </div>

          {/* Dates */}
          <div>
            <p
              className="text-sm font-semibold mb-2"
              style={{ color: brandBlue }}
            >
              Dates
            </p>
            <div className="flex gap-2 items-center">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border"
                style={{ borderColor: '#e5e7eb' }}
                onFocus={(e) => (e.currentTarget.style.borderColor = brandBlue)}
                onBlur={(e) => (e.currentTarget.style.borderColor = '#e5e7eb')}
              />
              <HiChevronRight className="text-gray-400 w-6 h-6" />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border"
                style={{ borderColor: '#e5e7eb' }}
                onFocus={(e) => (e.currentTarget.style.borderColor = brandBlue)}
                onBlur={(e) => (e.currentTarget.style.borderColor = '#e5e7eb')}
              />
            </div>
          </div>

          {/* Search CTA */}
          <motion.button
            onClick={handleSearch}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
            className="w-full text-white font-bold py-3 rounded-full text-lg"
            style={{ backgroundColor: brandBlue }}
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
