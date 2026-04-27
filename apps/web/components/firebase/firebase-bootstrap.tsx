"use client";

import { useEffect } from "react";

import { initializeFirebaseAnalytics } from "@/lib/firebase/client";

export function FirebaseBootstrap() {
  useEffect(() => {
    initializeFirebaseAnalytics().catch(console.error);
  }, []);

  return null;
}
