"use client";

import { useState } from "react";
import { FaPlane } from "react-icons/fa";
import { FiSearch} from "react-icons/fi";
import { HiChevronRight } from "react-icons/hi";

import Image from "next/image";



export default function SearchPage() {
  const [from, setFrom] = useState("New York");
  const [to, setTo] = useState("California");
  const [startDate, setStartDate] = useState("2025-01-05");
  const [endDate, setEndDate] = useState("2025-01-15");

  const handleSearch = () => {
    console.log("Search flights:", { from, to, startDate, endDate });
  };

  return (
        <div className="min-h-screen bg-[#fefaf6] flex flex-col items-center justify-start px-4 py-6 font-sans">
            {/* Ticket Header */}
            <div className="w-full max-w-sm rounded-t-[2rem] bg-blue-400 text-white flex items-center justify-between px-4 py-4 relative">

                {/* Logo + Title */}
                <div className="flex items-center gap-2">
                    <Image
                        src="/vercel.svg" 
                        alt="Travelog Logo"
                        width={32}
                        height={32}
                        className="object-contain rounded-full"
                    />
                    <h1 className="text-lg font-bold tracking-wide text-white">TRAVELOG</h1>
                </div>

                {/* Search Icon */}
                <div className="text-white text-xl">
                    <FiSearch className="w-6 h-6" />
                </div>

            </div>

        
            <div className="relative w-full max-w-sm bg-white rounded-b-[2rem] shadow-md px-6 py-6 space-y-6 -mt-1 z-0">

                {/* Flight Search Title */}
                <div className="text-center mb-2">
                    <h2 className="text-lg font-semibold text-blue-500">Flight Search</h2>
                </div>

                {/* Left and Right ticket notches */}
                <div className="absolute -left-3 top-14 w-6 h-6 bg-[#fefaf6] rounded-full z-10"></div>
                <div className="absolute -right-3 top-14 w-6 h-6 bg-[#fefaf6] rounded-full z-10"></div>
                {/* Dotted line between notches */}
                <div className="absolute left-3 right-3 top-16 border-t-2 border-dotted border-blue-200 z-10"></div>

                {/* FROM section */}
                <div className="mt-10">
                <p className="text-xs font-semibold text-gray-500 mb-1">FROM</p>
                <input
                    type="text"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                    className="w-full text-xl font-bold bg-transparent border-gray-300 focus:outline-none focus:border-blue-400"
                    placeholder="Enter origin"
                />
                </div>

                {/* Plane icon row */}
                <div className="flex items-center justify-center">
                <hr className="flex-grow border-blue-300" />
                <div className="mx-3 bg-blue-400 text-white rounded-full p-3">
                    <FaPlane className="w-4 h-4" />
                </div>
                <hr className="flex-grow border-blue-300" />
                </div>

                {/* TO section */}
                <div>
                <p className="text-xs font-semibold text-gray-500 mb-1">TO</p>
                <input
                    type="text"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    className="w-full text-xl font-bold bg-transparent border-gray-300 focus:outline-none focus:border-blue-400"
                    placeholder="Enter destination"
                />
                </div>

                {/* Dates section */}
                <div>
                    <p className="text-sm text-blue-500 font-semibold mb-2">Dates</p>
                    <div className="flex gap-2">
                        <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-md border border-gray-300"
                        />

                        <HiChevronRight className="text-gray-400 w-20 h-10" />

                        <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-md border border-gray-300"
                        />
                    </div>
                </div>

                {/* Search Button */}
                <button
                    onClick={handleSearch}
                    className="w-full bg-blue-500 text-white font-bold py-3 rounded-full text-lg hover:bg-blue-600 transition"
                    >
                    Search
                </button>
            </div>
        </div>
  );
}
