export interface RuntimeEnvironment {
  appEnv: "development" | "production" | "test";
  geminiApiKey: string | null;
  allowedOrigins: string[];
  assistantRequestPolicy: {
    maxBodyBytes: number;
    rateLimitWindowMs: number;
    rateLimitMaxRequests: number;
  };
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
  if (!trimmed || trimmed.length === 0) {
    return null;
  }

  if (trimmed === "undefined" || trimmed === "null") {
    return null;
  }

  return trimmed;
}

function parsePositiveIntegerEnvValue(
  value: string | undefined,
  fallbackValue: number,
  envName: string,
) {
  const normalizedValue = normalizeOptionalValue(value);

  if (!normalizedValue) {
    return fallbackValue;
  }

  const parsedValue = Number.parseInt(normalizedValue, 10);

  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    throw new Error(`${envName} must be a positive integer when provided.`);
  }

  return parsedValue;
}

export function getRuntimeEnvironment(): RuntimeEnvironment {
  const appEnvRaw = process.env.NEXT_PUBLIC_APP_ENV?.trim();
  const appEnv = appEnvRaw === "production" || appEnvRaw === "test" ? appEnvRaw : "development";
  const allowedOriginsValue = normalizeOptionalValue(process.env.ALLOWED_ORIGINS);

  return {
    appEnv,
    geminiApiKey: normalizeOptionalValue(process.env.GEMINI_API_KEY),
    allowedOrigins: (allowedOriginsValue ?? "")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
    assistantRequestPolicy: {
      maxBodyBytes: parsePositiveIntegerEnvValue(
        process.env.ASSISTANT_MAX_BODY_BYTES,
        4_096,
        "ASSISTANT_MAX_BODY_BYTES",
      ),
      rateLimitWindowMs: parsePositiveIntegerEnvValue(
        process.env.ASSISTANT_RATE_LIMIT_WINDOW_MS,
        60_000,
        "ASSISTANT_RATE_LIMIT_WINDOW_MS",
      ),
      rateLimitMaxRequests: parsePositiveIntegerEnvValue(
        process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS,
        30,
        "ASSISTANT_RATE_LIMIT_MAX_REQUESTS",
      ),
    },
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
  };
}

export function validateRuntimeEnvironment(
  runtimeEnvironment: RuntimeEnvironment = getRuntimeEnvironment(),
) {
  if (runtimeEnvironment.appEnv === "production" && !runtimeEnvironment.geminiApiKey) {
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

  for (const origin of runtimeEnvironment.allowedOrigins) {
    try {
      new URL(origin);
    } catch {
      throw new Error(`ALLOWED_ORIGINS contains an invalid URL: ${origin}`);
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
