"use client";
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyD43PyWsi0WarDfC0WH-yWopabFcOVxoTY",
  authDomain: "travelog-529e5.firebaseapp.com",
  projectId: "travelog-529e5",
  storageBucket: "travelog-529e5.firebasestorage.app",
  messagingSenderId: "763517277198",
  appId: "1:763517277198:web:fa6fbc60ca747f6981985f",
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
