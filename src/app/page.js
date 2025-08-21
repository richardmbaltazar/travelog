'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { useAuthState, useSignOut } from 'react-firebase-hooks/auth';
import {
  Plus,
  Menu,
  MapPin,
  Calendar,
  Users,
  Clock,
  Plane,
  Mountain,
  Camera,
  Coffee,
  Building,
  Waves,
  Edit3,
} from 'lucide-react';
import BurgerMenu from '@/components/layout/burgerMenu';
import EditProfileOverlay from '@/components/layout/EditProfileOverlay';
import { motion, AnimatePresence } from 'framer-motion';
import { getIdToken } from '@/utils/getIdToken';

// Cycle through these to keep the same visual style as the original mock cards
const CARD_COLORS = [
  'from-[#E67E50] to-[#D86A47]',
  'from-[#BC8CF2] to-[#A073E8]',
  'from-[#6EC5F8] to-[#3CA1DA]',
  'from-[#C6F755] to-[#A8D946]',
  'from-[#A2DBFA] to-[#6EC5F8]',
  'from-[#E67E50] to-[#BC8CF2]',
];

const ICON_COMPONENTS = [Building, Coffee, Building, Camera, Mountain, Waves];

function destKeyForStats(val) {
  if (!val) return null;
  if (typeof val === 'string') return val.trim();
  if (val.name) return String(val.name).trim();
  if (val._id) return String(val._id).trim();
  if (val.country) return String(val.country).trim();
  return null;
}

export default function Home() {
  const [user, loading] = useAuthState(auth);
  const [signOut] = useSignOut(auth);
  const router = useRouter();
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // real itineraries from API (mapped to original card shape)
  const [itineraries, setItineraries] = useState([]);

  // dynamic stats for the header cards
  const [stats, setStats] = useState({ total: 0, countries: 0, thisYear: 0 });

  useEffect(() => {
    if (!loading && !user) {
      router.push('/sign-in');
    }
  }, [user, loading, router]);
  // To get the Firebase token, uncomment these lines:
  //const idToken = auth.currentUser.getIdToken(/* forceRefresh */ true);
  //console.log('TOKEN: ', idToken);

  //firebase token the loooonnnggg way (but better for testing)
  useEffect(() => {
    if (loading || !user) return;
    auth.currentUser
      ?.getIdToken?.(true)
      .then((idToken) => {
        console.log('TOKEN:', idToken);
        localStorage.setItem('idToken', idToken);
        localStorage.setItem('authToken', idToken);
      })
      .catch((e) => console.warn('getIdToken failed:', e));
  }, [loading, user]);

  // Remove loader if it survived to this page (for Global Loader) when user clicks the back button
  useEffect(() => {
    const el = document.getElementById('global-loading');
    if (el) el.remove();
  }, []);

  // Use API trips and convert them to the original card fields
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (loading || !user) return;
      try {
        const token = await getIdToken();
        const res = await fetch('/api/trips', {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        });
        if (!res.ok) {
          // Keep original UI; just log errors
          console.error('Failed to load trips', res.status);
          if (!cancelled) {
            setItineraries([]);
            setStats({ total: 0, countries: 0, thisYear: 0 });
          }
          return;
        }
        const { trips } = await res.json();

        // --- compute accurate stats from raw trips --- //
        const total = (trips || []).length;

        const countries = new Set(
          (trips || [])
            .map((t) => destKeyForStats(t.destination))
            .filter(Boolean)
        ).size;

        const year = new Date().getFullYear();
        const thisYear = (trips || []).filter((t) => {
          const s = t?.startDate ? new Date(t.startDate) : null;
          const e = t?.endDate ? new Date(t.endDate) : null;
          return (
            (s && s.getFullYear() === year) || (e && e.getFullYear() === year)
          );
        }).length;

        if (!cancelled) setStats({ total, countries, thisYear });
        // --- end stats --- //
        // Make sure creator (trip.userId) is included in travelerIds
        try {
          const toFix = (trips || []).filter((t) => {
            const owner = t?.userId ? String(t.userId) : null;
            const arr = Array.isArray(t?.travelerIds)
              ? t.travelerIds.map(String)
              : [];
            return owner && !arr.includes(owner);
          });

          if (toFix.length) {
            await Promise.all(
              toFix.map((t) => {
                const owner = String(t.userId);
                const arr = Array.isArray(t.travelerIds)
                  ? t.travelerIds.map(String)
                  : [];
                const next = Array.from(new Set([owner, ...arr]));
                return fetch('/api/trips', {
                  method: 'PATCH',
                  headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({ tripId: t._id, travelerIds: next }),
                }).catch((e) =>
                  console.warn('backfill travelerIds failed:', e)
                );
              })
            );
          }
        } catch (e) {
          console.warn('travelerIds backfill error:', e);
        }
        // End backfill

        // Map backend trips to the original mock card structure
        const mapped = (trips || []).map((t, idx) => {
          const Icon = ICON_COMPONENTS[idx % ICON_COMPONENTS.length];
          const start = t?.startDate ? new Date(t.startDate) : null;
          const end = t?.endDate ? new Date(t.endDate) : null;
          const days =
            start && end
              ? Math.max(1, Math.round((end - start) / 86400000) + 1)
              : null;

          // Show correct traveler count immediately (owner + existing travelerIds)
          const ownerId = t?.userId ? String(t.userId) : null;
          const rawIds = Array.isArray(t?.travelerIds)
            ? t.travelerIds.map(String)
            : [];
          const merged = ownerId
            ? Array.from(new Set([ownerId, ...rawIds]))
            : rawIds;
          const travelerCount = Math.max(1, merged.length); // guard to at least 1

          return {
            name: t?.title || 'Untitled Trip',
            icon: <Icon className="w-8 h-8" />,
            color: CARD_COLORS[idx % CARD_COLORS.length],
            duration: days ? `${days} day${days > 1 ? 's' : ''}` : '—',
            // Travelers = number of unique IDs including creator
            travelers: travelerCount,
            date: start
              ? start.toLocaleString(undefined, {
                  month: 'long',
                  year: 'numeric',
                })
              : '',
          };
        });

        if (!cancelled) setItineraries(mapped);
      } catch (e) {
        console.error('Trips load error:', e);
        if (!cancelled) {
          setItineraries([]);
          setStats({ total: 0, countries: 0, thisYear: 0 });
        }
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [loading, user]);

  const handleCreateNew = () => {
    router.push('/search');
  };

  const handleItineraryClick = (itinerary) => {
    console.log('Open itinerary:', itinerary.name);
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#fefaf6] to-[#A2DBFA]/10">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#3CA1DA] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500">Loading your adventures...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fefaf6] px-4 py-6 font-sans relative">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">My Itineraries</h1>
          <p className="text-gray-600 text-sm mt-1">Plan your next adventure</p>
        </div>

        <button
          onClick={() => setIsMenuOpen(true)}
          className="w-12 h-12 bg-gradient-to-r from-[#3CA1DA] to-[#6EC5F8] text-white rounded-xl flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        {/* Total Trips */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-start space-x-2 mb-2">
            <Plane className="w-5 h-5 text-[#3CA1DA]" />
            <span className="text-xs text-gray-500 whitespace-nowrap">
              Total Trips
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mx-0.25">
            {stats.total}
          </p>
        </div>

        {/* Countries */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-start space-x-2 mb-2">
            <MapPin className="w-5 h-5 text-[#E67E50] " />
            <span className="text-xs text-gray-500 whitespace-nowrap">
              Countries
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mx-0.5">
            {stats.countries}
          </p>
        </div>

        {/* This Year */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-start space-x-2 mb-2">
            <Calendar className="w-5 h-5 text-[#BC8CF2]" />
            <span className="text-xs text-gray-500 whitespace-nowrap">
              This Year
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mx-0.5">
            {stats.thisYear}
          </p>
        </div>
      </div>

      {/* Itinerary Cards */}
      <div className="grid grid-cols-2 gap-4">
        {/* Create New */}
        <button
          onClick={handleCreateNew}
          className="aspect-square bg-gradient-to-br from-white to-gray-50 rounded-2xl border-2 border-dashed border-[#3CA1DA]/30 flex flex-col items-center justify-center text-[#3CA1DA] hover:border-[#3CA1DA]/60 hover:bg-[#3CA1DA]/5 transition-all duration-200 hover:scale-[1.02] shadow-sm"
        >
          <div className="w-16 h-16 bg-gradient-to-r from-[#3CA1DA] to-[#6EC5F8] rounded-2xl flex items-center justify-center mb-3 shadow-lg">
            <Plus className="w-8 h-8 text-white" />
          </div>
          <p className="text-sm font-semibold">Create New Trip</p>
          <p className="text-xs text-gray-500 mt-1">Start planning</p>
        </button>

        {/* Trips */}
        {itineraries.map((itinerary, index) => (
          <button
            key={index}
            onClick={() => handleItineraryClick(itinerary)}
            className="aspect-square bg-white rounded-2xl p-4 shadow-md flex flex-col border border-gray-100 relative overflow-hidden group"
          >
            {/* Gradient Overlay */}
            <div
              className={`absolute inset-0 bg-gradient-to-br ${itinerary.color} opacity-10 group-hover:opacity-20 transition-opacity`}
            />

            {/* Icon */}
            <div
              className={`w-12 h-12 bg-gradient-to-r ${itinerary.color} rounded-xl flex items-center justify-center text-white mb-3 shadow-sm relative z-10`}
            >
              {itinerary.icon}
            </div>

            {/* Content */}
            <div className="relative z-10 flex flex-col h-full">
              <h3 className="text-sm font-bold text-gray-900 text-left leading-tight">
                {itinerary.name}
              </h3>

              <div className="flex-grow" />

              <div className="pt-2 space-y-1 text-left">
                <div className="flex items-center text-xs text-gray-600">
                  <Clock className="w-3 h-3 mr-1" />
                  {itinerary.duration}
                </div>
                <div className="flex items-center text-xs text-gray-600">
                  <Users className="w-3 h-3 mr-1" />
                  {itinerary.travelers} travelers
                </div>
                <div className="flex items-center text-xs text-gray-500">
                  <Calendar className="w-3 h-3 mr-1" />
                  {itinerary.date}
                </div>
              </div>
            </div>

            {/* Edit Button */}
            <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="w-6 h-6 bg-white/90 rounded-full flex items-center justify-center">
                <Edit3 className="w-3 h-3 text-gray-600" />
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Footer Note */}
      <div className="mt-8 text-center">
        <p className="text-gray-500 text-sm">
          Tap any trip to view details or create a new adventure
        </p>
      </div>

      {/* BurgerMenu and EditProfileOverlay*/}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/40"
              onClick={() => setIsMenuOpen(false)}
            />

            {/* Slide-in Menu */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="fixed inset-y-0 right-0 z-50 w-[90%] max-w-xs"
            >
              <BurgerMenu
                onClose={() => setIsMenuOpen(false)}
                onEditProfile={() => {
                  setIsMenuOpen(false);
                  setShowEditProfile(true);
                }}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>
      {showEditProfile && (
        <>
          {console.log('Rendering EditProfileOverlay')}
          <EditProfileOverlay
            onClose={() => setShowEditProfile(false)}
            user={user}
          />
        </>
      )}
    </div>
  );
}
