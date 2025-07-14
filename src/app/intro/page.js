"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination, Autoplay } from "swiper/modules"; 
import "swiper/css";
import "swiper/css/pagination";

const slides = [
  {
    title: "One notification every day",
    description: "Be ready when it arrives — it's time to Travelog.",
    image: "/google-logo.png",
  },
  {
    title: "Capture your moment",
    description: "Take a snap, write a note, or log your memory instantly.",
    image: "/google-logo.png",
  },
  {
    title: "Explore with friends",
    description: "See what your friends are exploring in real-time.",
    image: "/google-logo.png",
  },
];

export default function IntroPage() {
  const swiperRef = useRef(null);
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center px-4">
      <div className="w-full max-w-sm flex flex-col justify-between h-full py-6">
        {/* Header */}
        <div className="flex justify-between items-center text-sm px-1">
          <span className="font-bold text-lg">Travelog</span>
        </div>

        {/* Swiper */}
        <div className="flex-grow mt-4">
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
                <div className="flex flex-col items-center justify-between h-full py-6">
                  <div className="w-full h-64 rounded-xl overflow-hidden">
                    <img
                      src={slide.image}
                      alt={slide.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="text-center mt-6 mb-4">
                    <h2 className="text-xl font-bold mb-2">{slide.title}</h2>
                    <p className="text-sm text-gray-300 px-2">{slide.description}</p>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>

        {/* Continue Button */}
        <div className="mt-6 px-1">
          <button
            onClick={() => router.push("/")}
            className="w-full bg-white text-black font-semibold py-2 rounded-md text-sm hover:opacity-90 transition cursor-pointer"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
