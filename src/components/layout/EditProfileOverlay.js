'use client';

import { useState, useEffect } from 'react';
import { ChevronLeft, Lock, ChevronDown } from 'lucide-react';
import { getIdToken } from '@/utils/getIdToken';

// same color/initial helper as menu
function letterAndColor(name, email) {
  const base = (name && name.trim()) || email || 'User';
  const letter = base.trim().charAt(0).toUpperCase() || 'U';
  const palette = [
    '#F4511E',
    '#D81B60',
    '#8E24AA',
    '#3949AB',
    '#1E88E5',
    '#039BE5',
    '#00897B',
    '#43A047',
    '#7CB342',
    '#F9A825',
  ];
  const key = (email || name || 'user').toLowerCase();
  const hash = Array.from(key).reduce((a, c) => a + c.charCodeAt(0), 0);
  const color = palette[hash % palette.length];
  return { letter, color };
}

export default function EditProfileOverlay({ onClose, user, onSaved }) {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: user?.email || '',
    phoneCountry: '+1',
    phoneNumber: '',
    birth: '',
    gender: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const token = await getIdToken();
        if (!token) return;
        const res = await fetch('/api/user', {
          headers: { Authorization: `${token}` },
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!mounted) return;

        const first = data?.name?.split(' ')?.[0] || '';
        const last = data?.name?.split(' ')?.slice(1)?.join(' ') || '';
        setFormData((prev) => ({
          ...prev,
          firstName: first,
          lastName: last,
          email: data?.email || prev.email,
        }));
      } catch {}
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = await getIdToken();
      if (!token) return;

      // Build name for API
      const computedName =
        [formData.firstName?.trim(), formData.lastName?.trim()]
          .filter(Boolean)
          .join(' ') ||
        formData.username?.trim() ||
        '';

      const payload = { email: formData.email, name: computedName };

      // PATCH user API
      await fetch('/api/user', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `${token}`,
        },
        body: JSON.stringify(payload),
      });

      onSaved?.({ email: payload.email, name: payload.name });
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const previewName =
    [formData.firstName, formData.lastName].filter(Boolean).join(' ') ||
    formData.username ||
    user?.displayName ||
    '';
  const { letter, color } = letterAndColor(previewName, formData.email);

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      style={{
        background: 'linear-gradient(135deg, #E57373 0%, #BA68C8 100%)',
      }}
    >
      {/* Header with centered avatar */}
      <div className="relative pt-12 pb-8">
        <button
          className="absolute top-12 left-6 p-2 text-white/80 hover:text-white transition-colors"
          onClick={onClose}
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <div className="w-full flex items-center justify-center">
          <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-lg">
            <div
              className="w-full h-full rounded-full flex items-center justify-center text-white font-semibold text-2xl select-none"
              style={{ backgroundColor: color }}
              aria-label="Profile avatar"
            >
              {letter}
            </div>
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
          {['firstName', 'lastName', 'username', 'email'].map((field) => (
            <div key={field}>
              <label className="block text-gray-600 text-sm mb-2">
                {field.charAt(0).toUpperCase() + field.slice(1)}
              </label>
              <input
                type={field === 'email' ? 'email' : 'text'}
                name={field}
                value={formData[field]}
                onChange={handleInputChange}
                className="w-full px-4 py-4 border border-gray-300 rounded-xl text-gray-900 text-base focus:border-blue-500 focus:outline-none transition-colors"
                readOnly={field === 'email'}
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
                  {['+1', '+44', '+91', '+234'].map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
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
                  'January',
                  'February',
                  'March',
                  'April',
                  'May',
                  'June',
                  'July',
                  'August',
                  'September',
                  'October',
                  'November',
                  'December',
                ].map((month) => (
                  <option key={month} value={month.toLowerCase()}>
                    {month}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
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
                {['Male', 'Female', 'Other', 'Prefer not to say'].map((g) => (
                  <option key={g} value={g.toLowerCase().replace(/ /g, '-')}>
                    {g}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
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
              disabled={saving}
              className="px-8 py-2 border border-blue-600 text-blue-600 rounded-full text-lg hover:bg-blue-50 transition-colors"
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
