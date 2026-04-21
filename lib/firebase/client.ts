import { getApp, getApps, initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";

import { getFirebaseWebConfig } from "@/lib/firebase/config";

export function getFirebaseApp() {
  const config = getFirebaseWebConfig();

  if (!config) {
    return null;
  }

  return getApps().length > 0 ? getApp() : initializeApp(config);
}

export async function initializeFirebaseAnalytics() {
  const app = getFirebaseApp();

  if (!app || !(await isSupported())) {
    return null;
  }

  return getAnalytics(app);
}

