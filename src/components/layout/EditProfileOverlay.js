"use client";

import { useState } from "react";
import Image from "next/image";
import { FaEdit } from "react-icons/fa";

export default function EditProfileOverlay({ onClose, user }) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState(user?.email || "");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState("");

  const handleSave = () => {
    console.log("Profile saved:", {
      firstName,
      lastName,
      username,
      email,
      birthDate,
      gender,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-[#fefaf6] z-50 flex justify-center items-start pt-30">
      {/* Back Arrow */}
      <div
        onClick={onClose}
        className="absolute top-6 left-4 text-2xl cursor-pointer"
      >
        ←
      </div>

      {/* Blue Card */}
      <div className="relative bg-[#42a5dc] rounded-t-[2.5rem] w-[100%] h-[100%] max-w-md px-6 pb-10 pt-20">
        {/* Avatar */}
        <div className="absolute -top-16 left-1/2 transform -translate-x-1/2">
          <div className="relative w-32 h-32">
            <div className="rounded-full bg-gray-300 overflow-hidden shadow-lg border-4 border-[#fefaf6] w-full h-full relative z-0">
              <Image
                src="/google-logo.png"
                alt="Avatar"
                fill
                className="object-cover rounded-full"
              />
            </div>
            <div className="absolute bottom-2 right-2 z-10 bg-white rounded-full p-1 shadow-md">
              <FaEdit className="text-blue-500 text-sm" />
            </div>
          </div>
        </div>

        {/* Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSave();
          }}
          className="mt-4 flex flex-col gap-5"
        >
          {[
            { label: "First Name", value: firstName, setValue: setFirstName },
            { label: "Last Name", value: lastName, setValue: setLastName },
            { label: "Username", value: username, setValue: setUsername },
          ].map(({ label, value, setValue }) => (
            <div key={label} className="flex flex-col">
              <label className="text-white text-sm mb-1">{label}</label>
              <input
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="rounded-full px-4 py-2 border border-black text-black bg-white"
              />
            </div>
          ))}

          <div className="flex flex-col">
            <label className="text-white text-sm mb-1">Email</label>
            <input
              value={email}
              readOnly
              className="rounded-full px-4 py-2 border border-black text-black bg-gray-100"
            />
          </div>

          <div className="flex flex-col">
            <label className="text-white text-sm mb-1">Birth Date</label>
            <input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="rounded-full px-4 py-2 border border-black text-black bg-white"
            />
          </div>

          <div className="flex flex-col relative">
            <label className="text-white text-sm mb-1">Gender</label>
            <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="appearance-none rounded-full px-4 py-2 border border-black text-black bg-white pr-10"
            >
                <option value="">Select</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="nonbinary">Non-binary</option>
                <option value="other">Other</option>
                <option value="prefer_not">Prefer not to say</option>
            </select>
            {/* Custom dropdown icon */}
            <div className="pointer-events-none absolute right-5 top-[36px] text-black">
                ▼
            </div>
        </div>

          <button
            type="submit"
            className="mt-6 mx-auto px-8 py-2 border border-white text-white rounded-full text-lg"
          >
            Save
          </button>
        </form>
      </div>
    </div>
  );
}
