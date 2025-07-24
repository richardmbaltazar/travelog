'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination, Autoplay } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';

const slides = [
  {
    title: 'One notification every day',
    description: "Be ready when it arrives — it's time to Travelog.",
    image: '/google-logo.png',
  },
  {
    title: 'Capture your moment',
    description: 'Take a snap, write a note, or log your memory instantly.',
    image: '/google-logo.png',
  },
  {
    title: 'Explore with friends',
    description: 'See what your friends are exploring in real-time.',
    image: '/google-logo.png',
  },
];

export default function Home() {
  const [user, loading] = useAuthState(auth);
  const router = useRouter();
  const swiperRef = useRef(null);
  const [currentIndex, setCurrentIndex] = useState(0);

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
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-10 bg-[#fefaf6] text-center font-sans relative">
      {/* Welcome Header */}
      <div className="mb-10">
        <h1 className="text-4xl font-bold mb-2">Welcome to</h1>
        <h2 className="text-5xl font-bold text-black mb-6">Travelog!</h2>

        {/* Swiper */}
        <div className="w-[280px] max-w-md mx-auto">
          <Swiper
            pagination={{ clickable: true }}
            autoplay={{ delay: 3000, disableOnInteraction: false }}
            modules={[Pagination, Autoplay]}
            onSwiper={(swiper) => (swiperRef.current = swiper)}
            onSlideChange={(swiper) => setCurrentIndex(swiper.activeIndex)}
            className="h-full"
          >
            {slides.map((slide, i) => (
              <SwiperSlide key={i}>
                <div className="flex flex-col items-center justify-between h-full py-4 pb-8">
                  <div className="w-full h-64 rounded-xl overflow-hidden shadow-md mb-4">
                    <img
                      src={slide.image}
                      alt={slide.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="text-center">
                    <h2 className="text-lg font-semibold mb-1">
                      {slide.title}
                    </h2>
                    <p className="text-sm text-gray-700 px-4">
                      {slide.description}
                    </p>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>

      {/* Action Section */}
      <div className="flex flex-col items-center gap-3">
        <p className="text-sm text-gray-600 mb-1">Ready to explore?</p>
        <button
          onClick={() => router.push('/')}
          className="bg-blue-400 hover:bg-blue-500 text-black text-xl font-semibold px-8 py-3 rounded-full shadow transition"
        >
          YES
        </button>
      </div>
    </div>
  );
}
