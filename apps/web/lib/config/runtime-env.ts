export interface RuntimeEnvironment {
  appEnv: "development" | "production" | "test";
  geminiApiKey: string | null;
  allowedOrigins: string[];
  rateLimit: {
    redisRestUrl: string | null;
    redisRestToken: string | null;
    redisRequired: boolean;
  };
  operatorAuth: {
    required: boolean;
    firebaseProjectId: string | null;
    roleCollection: string;
  };
  appCheck: {
    required: boolean;
    firebaseProjectNumber: string | null;
    allowedAppIds: string[];
    siteKey: string | null;
    debugToken: string | null;
  };
  assistantRequestPolicy: {
    maxBodyBytes: number;
    rateLimitWindowMs: number;
    rateLimitMaxRequests: number;
  };
  operatorRequestPolicy: {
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

function parseBooleanEnvValue(value: string | undefined, fallbackValue: boolean, envName: string) {
  const normalizedValue = normalizeOptionalValue(value);

  if (!normalizedValue) {
    return fallbackValue;
  }

  if (normalizedValue.toLowerCase() === "true") {
    return true;
  }

  if (normalizedValue.toLowerCase() === "false") {
    return false;
  }

  throw new Error(`${envName} must be \"true\" or \"false\" when provided.`);
}

export function getRuntimeEnvironment(): RuntimeEnvironment {
  const appEnvRaw = process.env.NEXT_PUBLIC_APP_ENV?.trim();
  const appEnv = appEnvRaw === "production" || appEnvRaw === "test" ? appEnvRaw : "development";
  const allowedOriginsValue = normalizeOptionalValue(process.env.ALLOWED_ORIGINS);
  const redisRequired = parseBooleanEnvValue(
    process.env.REDIS_RATE_LIMIT_REQUIRED,
    false,
    "REDIS_RATE_LIMIT_REQUIRED",
  );
  const operatorAuthRequired = parseBooleanEnvValue(
    process.env.FIREBASE_AUTH_REQUIRED,
    false,
    "FIREBASE_AUTH_REQUIRED",
  );
  const appCheckRequired = parseBooleanEnvValue(
    process.env.APP_CHECK_REQUIRED,
    appEnv === "production",
    "APP_CHECK_REQUIRED",
  );
  const appCheckAllowedAppIds = [
    ...new Set(
      [
        ...(normalizeOptionalValue(process.env.APP_CHECK_ALLOWED_APP_IDS)
          ?.split(",")
          .map((appId) => appId.trim())
          .filter(Boolean) ?? []),
        normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_APP_ID),
      ].filter((appId): appId is string => Boolean(appId)),
    ),
  ];

  return {
    appEnv,
    geminiApiKey: normalizeOptionalValue(process.env.GEMINI_API_KEY),
    allowedOrigins: (allowedOriginsValue ?? "")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
    rateLimit: {
      redisRestUrl: normalizeOptionalValue(process.env.REDIS_REST_URL),
      redisRestToken: normalizeOptionalValue(process.env.REDIS_REST_TOKEN),
      redisRequired,
    },
    operatorAuth: {
      required: operatorAuthRequired,
      firebaseProjectId: normalizeOptionalValue(process.env.FIREBASE_PROJECT_ID),
      roleCollection:
        normalizeOptionalValue(process.env.OPERATOR_ROLE_COLLECTION) ?? "operator-roles",
    },
    appCheck: {
      required: appCheckRequired,
      firebaseProjectNumber: normalizeOptionalValue(process.env.FIREBASE_PROJECT_NUMBER),
      allowedAppIds: appCheckAllowedAppIds,
      siteKey: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY),
      debugToken: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN),
    },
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
    operatorRequestPolicy: {
      rateLimitWindowMs: parsePositiveIntegerEnvValue(
        process.env.OPERATOR_RATE_LIMIT_WINDOW_MS,
        60_000,
        "OPERATOR_RATE_LIMIT_WINDOW_MS",
      ),
      rateLimitMaxRequests: parsePositiveIntegerEnvValue(
        process.env.OPERATOR_RATE_LIMIT_MAX_REQUESTS,
        60,
        "OPERATOR_RATE_LIMIT_MAX_REQUESTS",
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

  if (runtimeEnvironment.appCheck.required && !runtimeEnvironment.appCheck.firebaseProjectNumber) {
    throw new Error(
      "App Check verification requires FIREBASE_PROJECT_NUMBER to be provided when APP_CHECK_REQUIRED is enabled.",
    );
  }

  if (
    runtimeEnvironment.rateLimit.redisRequired &&
    (!runtimeEnvironment.rateLimit.redisRestUrl || !runtimeEnvironment.rateLimit.redisRestToken)
  ) {
    throw new Error(
      "REDIS_RATE_LIMIT_REQUIRED requires both REDIS_REST_URL and REDIS_REST_TOKEN to be provided.",
    );
  }

  if (
    runtimeEnvironment.operatorAuth.required &&
    !runtimeEnvironment.operatorAuth.firebaseProjectId
  ) {
    throw new Error(
      "Operator auth requires FIREBASE_PROJECT_ID to be provided when FIREBASE_AUTH_REQUIRED is enabled.",
    );
  }

  if (
    runtimeEnvironment.appEnv === "production" &&
    runtimeEnvironment.appCheck.required &&
    !runtimeEnvironment.appCheck.siteKey
  ) {
    throw new Error(
      "Production App Check verification requires NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY to be provided.",
    );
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
