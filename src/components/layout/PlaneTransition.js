"use client";

import { createContext, useContext, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { FaPlane } from "react-icons/fa";

const PlaneTransitionContext = createContext({
  startPlaneTransition: () => {},
});

export function PlaneTransitionProvider({ children }) {
  const [isAnimating, setIsAnimating] = useState(false);
  const [targetRoute, setTargetRoute] = useState("");
  const [showChildren, setShowChildren] = useState(true);
  const router = useRouter();

  const startPlaneTransition = (url) => {
    setTargetRoute(url);
    setIsAnimating(true);
    setShowChildren(false); // hide old content
  };

  const handleAnimationComplete = () => {
    router.push(targetRoute);
    // Wait until *after* route push before showing children again
    setTimeout(() => {
      setIsAnimating(false);
      setShowChildren(true);
    }, 200);
  };

  return (
    <PlaneTransitionContext.Provider value={{ startPlaneTransition }}>
      {showChildren && children}
      <AnimatePresence>
        {isAnimating && (
          <motion.div
            key="plane-overlay"
            initial={{ y: "-100%" }}
            animate={{ y: "0%" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2, ease: "easeInOut" }}
            className="fixed inset-0 bg-[#fefaf6] z-[9999] flex items-start justify-center pointer-events-none"
            onAnimationComplete={handleAnimationComplete}
          >
            <motion.div
              initial={{ y: 0 }}
              animate={{ y: "120vh" }}
              transition={{ duration: 1.2, ease: "easeInOut" }}
              className="mt-[-40px]"
            >
              <FaPlane className="text-blue-500 w-32 h-32 rotate-90" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PlaneTransitionContext.Provider>
  );
}

export function usePlaneTransition() {
  return useContext(PlaneTransitionContext);
}
