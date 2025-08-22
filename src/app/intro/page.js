"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import {
  ArrowRight,
  Compass,
  Camera,
  Users,
  Bell,
  MapPin,
  Heart,
  Plane,
} from "lucide-react";
import Image from "next/image";

const slides = [
  {
    title: "One notification every day",
    description: "Be ready when it arrives — it's time to Travelog.",
    icon: Bell,
    color: "bg-blue-500",
    bgColor: "bg-blue-50",
  },
  {
    title: "Capture your moment",
    description: "Take a snap, write a note, or log your memory instantly.",
    icon: Camera,
    color: "bg-purple-500",
    bgColor: "bg-purple-50",
  },
  {
    title: "Explore with friends",
    description: "See what your friends are exploring in real-time.",
    icon: Users,
    color: "bg-green-500",
    bgColor: "bg-green-50",
  },
];

export default function Home() {
  const [user, loading] = useAuthState(auth);
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/sign-in");
    }
  }, [user, loading, router]);

  useEffect(() => {
    setIsVisible(true);
    intervalRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 4000);
    return () => clearInterval(intervalRef.current);
  }, []);

  const handleSlideClick = (index) => setCurrentIndex(index);
  const handleGetStarted = () => router.push("/");

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-start px-4 sm:px-6 py-10 relative overflow-y-auto">
      {/* Floating Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-2 h-2 bg-blue-300 rounded-full animate-pulse"></div>
        <div className="absolute top-28 right-10 w-1 h-1 bg-purple-300 rounded-full animate-pulse delay-1000"></div>
        <div className="absolute bottom-23 left-14 w-1.5 h-1.5 bg-green-300 rounded-full animate-pulse delay-500"></div>
        <div className="absolute top-60 left-1/2 w-1 h-1 bg-pink-300 rounded-full animate-pulse delay-2000"></div>
      </div>

      {/* Travel Icons */}
      <div className="absolute top-16 left-8 text-blue-200 animate-bounce">
        <Plane className="w-6 h-6 transform rotate-45" />
      </div>
      <div className="absolute top-24 right-8 text-purple-200 animate-bounce delay-1000">
        <MapPin className="w-5 h-5" />
      </div>
      <div className="absolute bottom-24 left-12 text-green-200 animate-bounce delay-500">
        <Compass className="w-5 h-5" />
      </div>

      <div
        className={`transition-all duration-1000 transform ${isVisible ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"}`}
      >
        {/* Welcome Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-3 mb-6">
            <Image
              src="/logo.png"
              alt="Travelog Logo"
              width={60}
              height={60}
              className="rounded-2xl object-cover"
            />
            <div>
              <h1 className="text-3xl font-light text-gray-600 leading-none">
                Welcome to
              </h1>
              <h2 className="text-4xl font-bold text-black leading-none">
                Travelog!
              </h2>
            </div>
          </div>
          <p className="text-gray-500 text-lg max-w-sm mx-auto leading-relaxed">
            Your journey begins here. Discover, capture, and share your
            adventures.
          </p>
        </div>

        {/* Feature Carousel */}
        <div className="w-full max-w-sm mx-auto mb-12 px-2">
          <div className="relative overflow-hidden rounded-3xl shadow-xl">
            <div
              className={`${slides[currentIndex].bgColor} p-8 rounded-3xl text-center min-h-[280px]`}
            >
              <div
                className={`w-16 h-16 ${slides[currentIndex].color} rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg`}
              >
                {React.createElement(slides[currentIndex].icon, {
                  className: "w-8 h-8 text-white",
                })}
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-4 leading-tight">
                {slides[currentIndex].title}
              </h3>
              <p className="text-gray-600 leading-relaxed text-base px-2">
                {slides[currentIndex].description}
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-center gap-3 mb-6">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => handleSlideClick(index)}
              className={`transition-all duration-300 rounded-full ${index === currentIndex ? "w-8 h-3 bg-black" : "w-3 h-3 bg-gray-300 hover:bg-gray-400"}`}
            />
          ))}
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-3 gap-4 max-w-sm w-full mx-auto mb-12">
          <div className="text-center p-4 bg-gray-50 rounded-2xl transition-all duration-300 hover:bg-gray-100 hover:scale-105">
            <Heart className="w-6 h-6 text-red-400 mx-auto mb-2" />
            <p className="text-xs font-medium text-gray-600">Save Favorites</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-2xl transition-all duration-300 hover:bg-gray-100 hover:scale-105">
            <MapPin className="w-6 h-6 text-blue-400 mx-auto mb-2" />
            <p className="text-xs font-medium text-gray-600">Track Places</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-2xl transition-all duration-300 hover:bg-gray-100 hover:scale-105">
            <Compass className="w-6 h-6 text-green-400 mx-auto mb-2" />
            <p className="text-xs font-medium text-gray-600">Discover</p>
          </div>
        </div>

        {/* Call to Action */}
        <div className="text-center">
          <p className="text-gray-500 mb-6 text-lg">
            Ready to start your adventure?
          </p>
          <button
            onClick={handleGetStarted}
            className="group bg-black text-white px-8 py-4 rounded-2xl font-semibold text-lg shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 hover:bg-gray-800 flex items-center gap-3 mx-auto"
          >
            <span>Let&apos;s Explore</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
          </button>
          <div className="flex items-center justify-center gap-6 mt-8 text-sm text-gray-400">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-400 rounded-full"></div>
              <span>Secure & Private</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
              <span>Always Free</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom decorative wave */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-100"></div>
    </div>
  );
}
