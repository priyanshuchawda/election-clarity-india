export interface RuntimeEnvironment {
  appEnv: "development" | "production" | "test";
  geminiApiKey: string | null;
  firebaseWebConfig: {
    apiKey: string | null;
    authDomain: string | null;
    projectId: string | null;
    storageBucket: string | null;
    messagingSenderId: string | null;
    appId: string | null;
    measurementId: string | null;
  };
}

function normalizeOptionalValue(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

export function getRuntimeEnvironment(): RuntimeEnvironment {
  const appEnvRaw = process.env.NEXT_PUBLIC_APP_ENV?.trim();
  const appEnv =
    appEnvRaw === "production" || appEnvRaw === "test"
      ? appEnvRaw
      : "development";

  return {
    appEnv,
    geminiApiKey: normalizeOptionalValue(process.env.GEMINI_API_KEY),
    firebaseWebConfig: {
      apiKey: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_API_KEY),
      authDomain: normalizeOptionalValue(
        process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      ),
      projectId: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID),
      storageBucket: normalizeOptionalValue(
        process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
      ),
      messagingSenderId: normalizeOptionalValue(
        process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      ),
      appId: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_APP_ID),
      measurementId: normalizeOptionalValue(
        process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
      ),
    },
  };
}

export function validateRuntimeEnvironment(
  runtimeEnvironment: RuntimeEnvironment = getRuntimeEnvironment(),
) {
  if (
    runtimeEnvironment.appEnv === "production" &&
    !runtimeEnvironment.geminiApiKey
  ) {
    throw new Error(
      "Production requires GEMINI_API_KEY to be provided via env or secret injection.",
    );
  }

  if (runtimeEnvironment.appEnv === "production") {
    const firebaseRequired = [
      runtimeEnvironment.firebaseWebConfig.apiKey,
      runtimeEnvironment.firebaseWebConfig.authDomain,
      runtimeEnvironment.firebaseWebConfig.projectId,
      runtimeEnvironment.firebaseWebConfig.storageBucket,
      runtimeEnvironment.firebaseWebConfig.messagingSenderId,
      runtimeEnvironment.firebaseWebConfig.appId,
    ];

    if (!firebaseRequired.every(Boolean)) {
      throw new Error(
        "Production requires the full NEXT_PUBLIC_FIREBASE_* web config to be present.",
      );
    }
  }

  return runtimeEnvironment;
}

let validatedRuntimeEnvironment: RuntimeEnvironment | null = null;

export function getValidatedRuntimeEnvironment() {
  if (!validatedRuntimeEnvironment) {
    validatedRuntimeEnvironment = validateRuntimeEnvironment();
  }

  return validatedRuntimeEnvironment;
}

export function resetValidatedRuntimeEnvironmentForTests() {
  validatedRuntimeEnvironment = null;
}
