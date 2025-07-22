"use client";

import { useRouter } from "next/navigation";
import { auth } from "@/app/firebase";
import { useAuthState, useSignOut } from "react-firebase-hooks/auth";
import {
  FaEdit,
  FaHome,
  FaSearch,
  FaInfoCircle,
  FaSignOutAlt,
} from "react-icons/fa";
import { HiChevronRight } from "react-icons/hi";
import Image from "next/image";

export default function BurgerMenu({ onClose, onEditProfile }) {

  const [user, loading] = useAuthState(auth);
  const [signOut] = useSignOut(auth);
  const router = useRouter();

  if (loading || !user) return null;

  return (
    <div className="fixed inset-0 z-40">
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      ></div>

      <div className="absolute top-0 right-0 h-full w-[90%] max-w-xs bg-blue-400 text-white p-6 rounded-l-3xl shadow-lg z-50 flex flex-col">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-2xl"
        >
          ✕
        </button>

        {/* User Info Section */}
        <div className="flex items-center mt-10">
          {/* Avatar */}
          <div className="relative w-[60px] h-[60px]">
            <div className="w-full h-full rounded-full bg-gray-300 overflow-hidden">
              <Image
                src="/google-logo.png"
                alt="Avatar"
                width={70}
                height={70}
                className="rounded-full object-cover"
              />
            </div>
            <div className="absolute bottom-0 right-0 bg-white rounded-full p-1">
              <FaEdit className="text-blue-500 text-xs" />
            </div>
          </div>

          {/* User Info */}
          <div className="ml-2 flex flex-col justify-center">
            <p className="text-base font-medium leading-tight">Username</p>
            <p className="text-xs text-white/90 leading-snug truncate">
              {user.email}
            </p>
            <button
            className="bg-white text-blue-500 text-xs font-medium px-2 py-0.5 rounded-full mt-1 self-start"
            onClick={() => {
                onClose();
                onEditProfile();
            }}
            >
                Edit Profile
            </button>
          </div>
        </div>

        {/* Navigation */}
        <div className="mt-10 space-y-4">
          <div
            className="flex justify-between items-center"
            onClick={() => {
              router.push("/");
              onClose();
            }}
          >
            <div className="flex items-center gap-3">
              <FaHome /> <span className="text-base">Home</span>
            </div>
            <HiChevronRight size={20} />
          </div>
          <div
            className="flex justify-between items-center"
            onClick={() => {
              router.push("/search");
              onClose();
            }}
          >
            <div className="flex items-center gap-3">
              <FaSearch /> <span className="text-base">Search</span>
            </div>
            <HiChevronRight size={20} />
          </div>
          <div
            className="flex justify-between items-center"
            onClick={() => {
              router.push("/about");
              onClose();
            }}
          >
            <div className="flex items-center gap-3">
              <FaInfoCircle /> <span className="text-base">About</span>
            </div>
            <HiChevronRight size={20} />
          </div>
          <div
            className="flex justify-between items-center"
            onClick={async () => {
              await signOut();
              onClose();
            }}
          >
            <div className="flex items-center gap-3">
              <FaSignOutAlt /> <span className="text-base">Log Out</span>
            </div>
            <HiChevronRight size={20} />
          </div>
        </div>
      </div>
    </div>
  );
}
