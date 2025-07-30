'use client';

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
import Image from 'next/image';

export default function BurgerMenu({ onClose, onEditProfile }) {
  const [user, loading] = useAuthState(auth);
  const [signOut] = useSignOut(auth);
  const router = useRouter();

  if (loading || !user) return null;

  return (
    <div className="fixed inset-0 z-40">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose}></div>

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
            <Image
              src="/google-logo.png"
              alt="Avatar"
              width={64}
              height={64}
              className="rounded-full border border-gray-200 object-cover"
            />
            {/* Pencil Icon */}
            <button
              onClick={() => {
                onClose();
                onEditProfile();
              }}
              className="absolute -bottom-1 -right-1 bg-white border border-gray-200 rounded-full p-1 hover:shadow"
            >
              <FaEdit className="text-blue-500 text-xs" />
            </button>
          </div>

          <div className="flex flex-col justify-center">
            <p className="text-base font-semibold truncate">
              {user.displayName || 'Username'}
            </p>
            <p className="text-sm text-gray-500 truncate max-w-[160px]">
              {user.email}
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
