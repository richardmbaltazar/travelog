"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSendPasswordResetEmail } from "react-firebase-hooks/auth";
import { auth } from "@/app/firebase";

export default function ResetPasswordPage() {
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const router = useRouter();

  const [statusMessage, setStatusMessage] = useState("");
  const [statusType, setStatusType] = useState(""); // 'success' or 'error'

  const [sendPasswordResetEmail] = useSendPasswordResetEmail(auth);

  const handleSendCode = async (e) => {
    e.preventDefault();
    console.log("Send reset code to email:", email);
    sendPasswordResetEmail(email);
    setStatusMessage("Verification code sent to your email.");
    setStatusType("success");
    setStep("code");
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    console.log("Verify code:", code);
    // TODO: Integrate code verification
    setStatusMessage("Code verified. You can now reset your password.");
    setStatusType("success");
    setStep("reset");
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    console.log(
      "Reset password for email:",
      email,
      "New password:",
      newPassword
    );
    // TODO: Integrate Firebase confirmPasswordReset
    setStatusMessage("Password reset successful!");
    setStatusType("success");
    router.push("/sign-in");
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-12 bg-white text-center">
      <div className="w-full max-w-xs">
        <h1 className="text-2xl font-bold mb-6">Reset Password</h1>

        {/* Status Message */}
        {statusMessage && (
          <p
            className={`text-sm mb-4 ${
              statusType === "success" ? "text-green-600" : "text-red-600"
            }`}
          >
            {statusMessage}
          </p>
        )}

        {/* Step 1: Email input */}
        {step === "email" && (
          <form onSubmit={handleSendCode} className="space-y-4">
            <input
              type="email"
              placeholder="Enter your email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <button
              type="submit"
              className="w-full bg-blue-500 text-white py-2 rounded-lg text-sm font-semibold hover:bg-blue-600 transition"
            >
              Send Verification Code
            </button>
          </form>
        )}

        {/* Step 2: Enter Code */}
        {step === "code" && (
          <form onSubmit={handleVerifyCode} className="space-y-4">
            <input
              type="text"
              placeholder="Enter verification code"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <button
              type="submit"
              className="w-full bg-blue-500 text-white py-2 rounded-lg text-sm font-semibold hover:bg-blue-600 transition"
            >
              Verify Code
            </button>
          </form>
        )}

        {/* Step 3: New Password */}
        {step === "reset" && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <input
              type="password"
              placeholder="Enter new password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <button
              type="submit"
              className="w-full bg-green-500 text-white py-2 rounded-lg text-sm font-semibold hover:bg-green-600 transition"
            >
              Reset Password
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
