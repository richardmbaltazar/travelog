'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { useAuthState, useSignOut } from 'react-firebase-hooks/auth';
import {
  FaEdit,
  FaHome,
  FaSearch,
  FaInfoCircle,
  FaSignOutAlt,
} from 'react-icons/fa';
import { HiChevronRight } from 'react-icons/hi';
import { getIdToken } from '@/utils/getIdToken';

// Stable letter+color avatar (like Google’s)
function letterAndColor(name, email) {
  const base = (name && name.trim()) || email || 'User';
  const letter = base.trim().charAt(0).toUpperCase() || 'U';
  const palette = [
    '#F4511E',
    '#D81B60',
    '#8E24AA',
    '#3949AB',
    '#1E88E5',
    '#039BE5',
    '#00897B',
    '#43A047',
    '#7CB342',
    '#F9A825',
  ];
  const key = (email || name || 'user').toLowerCase();
  const hash = Array.from(key).reduce((a, c) => a + c.charCodeAt(0), 0);
  const color = palette[hash % palette.length];
  return { letter, color };
}

// accept optional overrides; we’ll still fetch DB profile
export default function BurgerMenu({ onClose, onEditProfile, name, email }) {
  const [user, loading] = useAuthState(auth);
  const [signOut] = useSignOut(auth);
  const router = useRouter();

  // pull from /api/user so menu always reflects DB edits
  const [profile, setProfile] = useState(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = await getIdToken();
        if (!token) return;
        const res = await fetch('/api/user', {
          headers: { Authorization: `${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setProfile(data);
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, [loading, user]);

  if (loading) return null;
  if (!user && !name && !email && !profile) return null;

  const displayEmail = email || profile?.email || user?.email || '';
  const emailLocal = displayEmail ? displayEmail.split('@')[0] : '';
  const displayName =
    profile?.name ||
    name ||
    user?.displayName ||
    user?.providerData?.[0]?.displayName ||
    emailLocal ||
    'Username';

  const { letter, color } = letterAndColor(displayName, displayEmail);

  return (
    <div className="fixed inset-0 z-40">
      {/* Backdrop */}
      <div className="absolute inset-0" onClick={onClose}></div>

      {/* Menu Panel */}
      <div className="absolute top-0 right-0 h-full w-[90%] max-w-xs bg-white text-gray-800 p-6 rounded-l-3xl shadow-xl z-50 flex flex-col">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-xl text-gray-400 hover:text-gray-600"
        >
          ✕
        </button>

        {/* User Info */}
        <div className="flex items-center gap-4 mt-10 mb-6">
          <div className="relative w-[64px] h-[64px]">
            <div
              className="w-[68px] h-[68px] rounded-full border border-gray-200 flex items-center justify-center text-white font-semibold text-2xl select-none"
              style={{ backgroundColor: color }}
              aria-label="Account avatar"
            >
              {letter}
            </div>
          </div>

          <div className="flex flex-col justify-center">
            <p className="text-base font-semibold truncate">{displayName}</p>
            <p className="text-sm text-gray-500 truncate max-w-[160px]">
              {displayEmail}
            </p>
            <button
              onClick={() => {
                onClose();
                onEditProfile();
              }}
              className="text-xs text-blue-500 font-medium mt-1 mr-25 hover:underline"
            >
              Edit Profile
            </button>
          </div>
        </div>

        {/* Divider */}
        <hr className="border-gray-200 my-4" />

        {/* Navigation Options */}
        <nav className="space-y-3 flex-1">
          <MenuItem
            icon={<FaHome />}
            label="Home"
            onClick={() => router.push('/')}
            onClose={onClose}
          />
          <MenuItem
            icon={<FaSearch />}
            label="Search"
            onClick={() => router.push('/search')}
            onClose={onClose}
          />
          <MenuItem
            icon={<FaInfoCircle />}
            label="About"
            onClick={() => router.push('/about')}
            onClose={onClose}
          />
          <MenuItem
            icon={<FaSignOutAlt />}
            label="Log Out"
            onClick={async () => {
              await signOut();
              onClose();
            }}
          />
        </nav>
      </div>
    </div>
  );
}

// Sub-component for cleaner code
function MenuItem({ icon, label, onClick, onClose }) {
  return (
    <div
      onClick={() => {
        onClick();
        if (onClose) onClose();
      }}
      className="flex items-center justify-between group cursor-pointer p-3 rounded-lg hover:bg-gray-100 transition"
    >
      <div className="flex items-center gap-3 text-sm font-medium text-gray-700">
        {icon} <span>{label}</span>
      </div>
      <HiChevronRight className="text-gray-400 group-hover:translate-x-1 transition" />
    </div>
  );
}
