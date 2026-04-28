export type PublicAppEnv = "development" | "production" | "test";

function normalizeOptionalValue(value: string | undefined) {
  const trimmed = value?.trim();
  if (!trimmed || trimmed.length === 0) {
    return null;
  }

  if (trimmed === "undefined" || trimmed === "null") {
    return null;
  }

  return trimmed;
}

function resolveAppEnv(): PublicAppEnv {
  const appEnvRaw = process.env.NEXT_PUBLIC_APP_ENV?.trim();
  return appEnvRaw === "production" || appEnvRaw === "test" ? appEnvRaw : "development";
}

export interface PublicRuntimeEnvironment {
  appEnv: PublicAppEnv;
  firebaseWebConfig: {
    apiKey: string | null;
    authDomain: string | null;
    projectId: string | null;
    storageBucket: string | null;
    messagingSenderId: string | null;
    appId: string | null;
    measurementId: string | null;
  };
  appCheck: {
    siteKey: string | null;
  };
}

export function getPublicRuntimeEnvironment(): PublicRuntimeEnvironment {
  return {
    appEnv: resolveAppEnv(),
    firebaseWebConfig: {
      apiKey: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_API_KEY),
      authDomain: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN),
      projectId: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID),
      storageBucket: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET),
      messagingSenderId: normalizeOptionalValue(
        process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      ),
      appId: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_APP_ID),
      measurementId: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID),
    },
    appCheck: {
      siteKey: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY),
    },
  };
}
