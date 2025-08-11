'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import { auth } from '@/lib/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import BurgerMenu from '@/components/layout/burgerMenu';
import EditProfileOverlay from '@/components/layout/EditProfileOverlay';
import {
  ArrowLeft,
  MapPin,
  Sun,
  Calendar,
  Car,
  Utensils,
  Camera,
  Map,
  Building2,
  FileText,
  Languages,
  Star,
  User,
  BookOpen,
  Menu,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function DashboardPage() {
  const router = useRouter();
  const { destination } = useParams();
  const [user] = useAuthState(auth);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);

  useEffect(() => {
    if (!user) router.push('/');
  }, [user, router]);

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const quickActions = [
    {
      title: 'Things to Know',
      icon: <BookOpen className="w-6 h-6" />,
      color: 'bg-gradient-to-br from-[#E67E50] to-[#D86A47]',
      size: 'col-span-1 row-span-2',
    },
    {
      title: 'Places to Visit',
      icon: <Camera className="w-6 h-6" />,
      color: 'bg-gradient-to-br from-[#6EC5F8] to-[#3CA1DA]',
      size: 'col-span-1 row-span-3',
    },
    {
      title: 'Food & Dining',
      icon: <Utensils className="w-6 h-6" />,
      color: 'bg-gradient-to-br from-[#C6F755] to-[#A8D946]',
      size: 'col-span-1 row-span-3',
    },
    {
      title: 'Interactive Map',
      icon: <Map className="w-6 h-6" />,
      color: 'bg-gradient-to-br from-[#BC8CF2] to-[#A073E8]',
      size: 'col-span-1 row-span-2',
    },
  ];

  const additionalFeatures = [
    {
      title: 'Hotels & Stays',
      icon: <Building2 className="w-5 h-5" />,
      color: 'from-[#A2DBFA] to-[#6EC5F8]',
    },
    {
      title: 'Transportation',
      icon: <Car className="w-5 h-5" />,
      color: 'from-[#E67E50] to-[#D86A47]',
    },
    {
      title: 'Prep Essentials',
      icon: <FileText className="w-5 h-5" />,
      color: 'from-[#BC8CF2] to-[#A073E8]',
    },
    {
      title: 'Language Guide',
      icon: <Languages className="w-5 h-5" />,
      color: 'from-[#C6F755] to-[#A8D946]',
    },
  ];

  const reviews = [
    {
      id: 1,
      name: 'Sarah Mitchell',
      rating: 5,
      comment:
        'Absolutely stunning destination! The beaches were pristine and the local culture was fascinating.',
      date: '2 days ago',
    },
    {
      id: 2,
      name: 'Mike Chen',
      rating: 4,
      comment:
        'Great food scene and amazing weather. Perfect for a weekend getaway!',
      date: '1 week ago',
    },
  ];

  const handleGoToPlan = () => {
    const start = localStorage.getItem('travelogStartDate');
    const end = localStorage.getItem('travelogEndDate');

    if (start && end) {
      router.push(
        `/dashboard/${encodeURIComponent(destination)}/plan?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`
      );
    } else {
      alert('Missing trip data!');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fefaf6] via-[#A2DBFA]/10 to-[#BC8CF2]/5">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-200/50">
        <div className="flex justify-between items-center px-6 py-2">
          <button
            className="p-2 mt-2 mb-3 rounded-full hover:bg-gray-100"
            onClick={() => router.push('/')}
          >
            <ArrowLeft className="w-6 h-6 text-gray-700" />
          </button>
          {/* Header with Burger Icon */}
          <button
            onClick={() => setIsMenuOpen(true)}
            className="w-12 h-12 bg-gradient-to-r from-[#3CA1DA] to-[#6EC5F8] text-white rounded-xl flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Hero Section */}
      <div className="relative px-6 pt-8 pb-6">
        <div className="relative w-full h-64 rounded-3xl overflow-hidden shadow-2xl mb-6">
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent z-10"></div>
          <Image
            src={`/los-angeles-sunset-photo-l.jpg`}
            alt={`${destination} landscape`}
            fill
            className="object-cover"
          />
          <div className="absolute bottom-6 left-6 right-6 z-20 text-white">
            <h1 className="text-3xl font-bold mb-2">
              {decodeURIComponent(destination)}
            </h1>
            <p className="text-white/90 text-sm leading-relaxed">
              Discover the Golden State&apos; perfect blend of stunning
              coastlines, vibrant cities, and endless adventures.
            </p>
          </div>
        </div>

        {/* Weather Card */}
        <button
          onClick={() => router.push(`/dashboard/${destination}/weather`)}
          className="w-full bg-gradient-to-r from-[#6EC5F8] to-[#3CA1DA] rounded-2xl p-6 text-white shadow-lg mb-6 transition-all duration-200 transform hover:scale-105 text-left"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Sun className="w-8 h-8" />
              <div>
                <p className="text-2xl font-bold">75°F</p>
                <p className="text-white/80">Sunny & Clear</p>
              </div>
            </div>
            <div className="text-right text-white/80">
              <div className="flex items-center mb-1">
                <Calendar className="w-4 h-4 mr-2" />
                <span className="text-xs">{today}</span>
              </div>
              <div className="flex items-center">
                <MapPin className="w-4 h-4 mr-2" />
                <span className="text-sm">
                  {decodeURIComponent(destination)}
                </span>
              </div>
            </div>
          </div>
        </button>
      </div>

      {/* Quick Actions */}
      <div className="px-6 mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          Explore {decodeURIComponent(destination)}
        </h2>
        <div className="grid grid-cols-2 gap-4 auto-rows-fr">
          {quickActions.map((action, idx) => {
            const handleClick = () => {
              switch (action.title) {
                case 'Places to Visit':
                  router.push(
                    `/dashboard/${destination}/explore/places-to-visit`
                  );
                  break;
                case 'Food & Dining':
                  router.push(`/dashboard/${destination}/explore/food`);
                  break;
                case 'Things to Know':
                  router.push(`/dashboard/${destination}/prep`);
                  break;
                default:
                  break;
              }
            };

            return (
              <button
                key={idx}
                onClick={handleClick}
                className={`${action.color} ${action.size} rounded-2xl text-white p-6 shadow-lg flex flex-col justify-between transition-all duration-200 transform hover:scale-105 hover:shadow-xl`}
              >
                <div>{action.icon}</div>
                <div>
                  <h3 className="font-semibold">{action.title}</h3>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Features */}
      <div className="px-6 mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Plan Your Trip</h2>
        <div className="grid grid-cols-2 gap-3">
          {additionalFeatures.map((feature, idx) => {
            const handleClick = () => {
              switch (feature.title) {
                case 'Hotels & Stays':
                  router.push(`/dashboard/${destination}/explore/hotels`);
                  break;
                case 'Transportation':
                  router.push(`/dashboard/${destination}/transportation`);
                  break;
                case 'Prep Essentials':
                  router.push(`/dashboard/${destination}/prep`);
                  break;
                case 'Language Guide':
                  break;
                default:
                  break;
              }
            };

            return (
              <button
                key={idx}
                onClick={handleClick}
                className={`bg-gradient-to-r ${feature.color} text-white p-4 rounded-xl flex items-center space-x-3 transition-all duration-200 transform hover:scale-105`}
              >
                {feature.icon}
                <span className="text-sm font-medium">{feature.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* CTA */}
      <div className="px-6 mb-8">
        <button
          onClick={handleGoToPlan}
          className="w-full bg-gradient-to-r from-[#E67E50] to-[#D86A47] text-white py-4 rounded-2xl font-semibold text-lg shadow-xl transition-all duration-200 transform hover:scale-105"
        >
          Create My Trip Plan
        </button>
      </div>

      {/* Reviews */}
      <div className="px-6 mb-8">
        <div className="flex justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Traveler Reviews</h2>
          <button
            onClick={() => router.push(`/dashboard/${destination}/reviews`)}
            className="text-[#3CA1DA] text-sm font-medium hover:underline"
          >
            View All
          </button>
        </div>
        <div className="space-y-4">
          {reviews.map((review) => (
            <div
              key={review.id}
              className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100"
            >
              <div className="flex items-start space-x-4">
                <User className="w-6 h-6 text-blue-400 mt-1" />
                <div className="flex-1">
                  <div className="flex justify-between mb-2">
                    <h4 className="font-semibold text-gray-900">
                      {review.name}
                    </h4>
                    <div className="flex space-x-1">
                      {[...Array(review.rating)].map((_, i) => (
                        <Star
                          key={i}
                          className="w-4 h-4 text-yellow-400 fill-current"
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-gray-600 text-sm mb-2">{review.comment}</p>
                  <p className="text-gray-400 text-xs">{review.date}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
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
        <EditProfileOverlay
          onClose={() => setShowEditProfile(false)}
          user={user}
        />
      )}
    </div>
  );
}
