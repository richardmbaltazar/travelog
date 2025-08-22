"use client";

import { useState } from "react";
import Image from "next/image";
import { Camera, ChevronLeft, Lock, ChevronDown } from "lucide-react";

export default function EditProfileOverlay({ onClose, user }) {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    username: "",
    email: user?.email || "",
    phoneCountry: "+1",
    phoneNumber: "",
    birth: "",
    gender: "",
  });

  const [profileImage, setProfileImage] = useState("/google-logo.png");

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      // const reader = new FileReader();
      // reader.onload = (e) => {
      //   setProfileImage(e.target.result);
      // };
      // reader.readAsDataURL(file);
      console.log("Image uploaded:", file);
    }
  };

  const handleSave = () => {
    console.log("Profile saved:", formData);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      style={{
        background: "linear-gradient(135deg, #E57373 0%, #BA68C8 100%)",
      }}
    >
      <div className="relative pt-12 pb-8">
        <div className="absolute top-12 left-6">
          <button
            className="p-2 text-white/80 hover:text-white transition-colors"
            onClick={onClose}
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        </div>

        <div className="flex justify-center">
          <div className="relative">
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-lg">
              <Image
                src={profileImage}
                alt="Profile"
                fill
                className="object-cover rounded-full"
              />
            </div>
            <label className="absolute bottom-0 right-0 w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center cursor-pointer shadow-lg hover:bg-blue-700 transition-colors">
              <Camera className="w-4 h-4 text-white" />
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-t-3xl min-h-full pt-8 px-6 pb-12">
        <h1 className="text-2xl font-semibold text-gray-900 mb-8">
          Edit Profile
        </h1>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSave();
          }}
          className="space-y-6"
        >
          {["firstName", "lastName", "username", "email"].map((field) => (
            <div key={field}>
              <label className="block text-gray-600 text-sm mb-2">
                {field.charAt(0).toUpperCase() + field.slice(1)}
              </label>
              <input
                type={field === "email" ? "email" : "text"}
                name={field}
                value={formData[field]}
                onChange={handleInputChange}
                className="w-full px-4 py-4 border border-gray-300 rounded-xl text-gray-900 text-base focus:border-blue-500 focus:outline-none transition-colors"
                readOnly={field === "email"}
              />
            </div>
          ))}

          <div>
            <label className="block text-gray-600 text-sm mb-2">
              Phone Number
            </label>
            <div className="flex gap-3">
              <div className="relative">
                <select
                  name="phoneCountry"
                  value={formData.phoneCountry}
                  onChange={handleInputChange}
                  className="appearance-none px-4 py-4 pr-10 border border-gray-300 rounded-xl text-gray-900 text-base focus:border-blue-500 focus:outline-none transition-colors bg-white"
                >
                  {["+1", "+44", "+91", "+234"].map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
              </div>
              <input
                type="text"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleInputChange}
                className="flex-1 px-4 py-4 border border-gray-300 rounded-xl text-gray-900 text-base focus:border-blue-500 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <div className="relative">
              <select
                name="birth"
                value={formData.birth}
                onChange={handleInputChange}
                className="w-full appearance-none px-4 py-4 pr-10 border border-gray-300 rounded-xl text-gray-400 text-base focus:border-blue-500 focus:outline-none transition-colors bg-white"
              >
                <option value="">Birth</option>
                {[
                  "January",
                  "February",
                  "March",
                  "April",
                  "May",
                  "June",
                  "July",
                  "August",
                  "September",
                  "October",
                  "November",
                  "December",
                ].map((month) => (
                  <option key={month} value={month.toLowerCase()}>
                    {month}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
            </div>
          </div>

          <div>
            <div className="relative">
              <select
                name="gender"
                value={formData.gender}
                onChange={handleInputChange}
                className="w-full appearance-none px-4 py-4 pr-10 border border-gray-300 rounded-xl text-gray-400 text-base focus:border-blue-500 focus:outline-none transition-colors bg-white"
              >
                <option value="">Gender</option>
                {["Male", "Female", "Other", "Prefer not to say"].map((g) => (
                  <option key={g} value={g.toLowerCase().replace(/ /g, "-")}>
                    {g}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
            </div>
          </div>

          <div className="pt-4">
            <button
              type="button"
              className="w-full bg-blue-600 text-white py-4 rounded-2xl font-medium text-base flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors shadow-lg"
            >
              <span>Change Password</span>
              <Lock className="w-4 h-4" />
            </button>
          </div>

          <div className="text-center pt-6">
            <button
              type="submit"
              className="px-8 py-2 border border-blue-600 text-blue-600 rounded-full text-lg hover:bg-blue-50 transition-colors"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
