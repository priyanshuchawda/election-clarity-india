"use client";

import {
  type AppCheck,
  ReCaptchaV3Provider,
  getToken,
  initializeAppCheck,
} from "firebase/app-check";

import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";
import { getFirebaseApp } from "@/lib/firebase/client";

let appCheckInstance: AppCheck | null | undefined;

function getFirebaseAppCheck() {
  if (appCheckInstance !== undefined) {
    return appCheckInstance;
  }

  const app = getFirebaseApp();
  const {
    appCheck: { siteKey, debugToken },
  } = getValidatedRuntimeEnvironment();

  if (!app || !siteKey) {
    appCheckInstance = null;
    return appCheckInstance;
  }

  if (debugToken && process.env.NODE_ENV !== "production") {
    (
      globalThis as typeof globalThis & {
        FIREBASE_APPCHECK_DEBUG_TOKEN?: string;
      }
    ).FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken;
  }

  appCheckInstance = initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(siteKey),
    isTokenAutoRefreshEnabled: true,
  });

  return appCheckInstance;
}

export async function getFirebaseAppCheckToken() {
  const appCheck = getFirebaseAppCheck();

  if (!appCheck) {
    return null;
  }

  const tokenResult = await getToken(appCheck, false);
  return tokenResult.token || null;
}

export function resetFirebaseAppCheckForTests() {
  appCheckInstance = undefined;
}
