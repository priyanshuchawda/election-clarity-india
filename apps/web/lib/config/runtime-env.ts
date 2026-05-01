export interface RuntimeEnvironment {
  appEnv: "development" | "production" | "test";
  geminiApiKey: string | null;
  geminiGoogleSearchGroundingEnabled: boolean;
  allowedOrigins: string[];
  trustedProxy: boolean;
  publicOrigin: string | null;
  clientIdentity: {
    edgeClientIpHeader: string | null;
    edgeClientIpSignatureHeader: string | null;
    edgeClientIpSignatureSecret: string | null;
  };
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

function resolveAppEnv() {
  const appEnvRaw = process.env.NEXT_PUBLIC_APP_ENV?.trim();
  return appEnvRaw === "production" || appEnvRaw === "test" ? appEnvRaw : "development";
}

function parseCsvEnvValue(value: string | undefined) {
  return (normalizeOptionalValue(value) ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function resolveAppCheckAllowedAppIds() {
  return [
    ...new Set(
      [
        ...parseCsvEnvValue(process.env.APP_CHECK_ALLOWED_APP_IDS),
        normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_APP_ID),
      ].filter((appId): appId is string => Boolean(appId)),
    ),
  ];
}

function resolveFirebaseWebConfig() {
  return {
    apiKey: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_API_KEY),
    authDomain: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN),
    projectId: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID),
    storageBucket: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET),
    messagingSenderId: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID),
    appId: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_APP_ID),
    measurementId: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID),
  };
}

function resolveAssistantRequestPolicy() {
  return {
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
  };
}

function resolveOperatorRequestPolicy() {
  return {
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
  };
}

export function getRuntimeEnvironment(): RuntimeEnvironment {
  const appEnv = resolveAppEnv();
  const redisRequiredOverride = parseBooleanEnvValue(
    process.env.REDIS_RATE_LIMIT_REQUIRED,
    false,
    "REDIS_RATE_LIMIT_REQUIRED",
  );
  const redisRequired = appEnv === "production" || redisRequiredOverride;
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

  return {
    appEnv,
    geminiApiKey: normalizeOptionalValue(process.env.GEMINI_API_KEY),
    geminiGoogleSearchGroundingEnabled: parseBooleanEnvValue(
      process.env.GEMINI_GOOGLE_SEARCH_GROUNDING,
      false,
      "GEMINI_GOOGLE_SEARCH_GROUNDING",
    ),
    allowedOrigins: parseCsvEnvValue(process.env.ALLOWED_ORIGINS),
    trustedProxy: parseBooleanEnvValue(process.env.TRUST_PROXY, false, "TRUST_PROXY"),
    publicOrigin: normalizeOptionalValue(process.env.PUBLIC_ORIGIN),
    clientIdentity: {
      edgeClientIpHeader: normalizeOptionalValue(process.env.EDGE_CLIENT_IP_HEADER),
      edgeClientIpSignatureHeader: normalizeOptionalValue(
        process.env.EDGE_CLIENT_IP_SIGNATURE_HEADER,
      ),
      edgeClientIpSignatureSecret: normalizeOptionalValue(
        process.env.EDGE_CLIENT_IP_SIGNATURE_SECRET,
      ),
    },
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
      allowedAppIds: resolveAppCheckAllowedAppIds(),
      siteKey: normalizeOptionalValue(process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY),
    },
    assistantRequestPolicy: resolveAssistantRequestPolicy(),
    operatorRequestPolicy: resolveOperatorRequestPolicy(),
    firebaseWebConfig: resolveFirebaseWebConfig(),
  };
}

function assertProductionGeminiKey(runtimeEnvironment: RuntimeEnvironment) {
  if (runtimeEnvironment.appEnv === "production" && !runtimeEnvironment.geminiApiKey) {
    throw new Error(
      "Production requires GEMINI_API_KEY to be provided via env or secret injection.",
    );
  }
}

function assertProductionFirebaseConfig(runtimeEnvironment: RuntimeEnvironment) {
  if (runtimeEnvironment.appEnv !== "production") {
    return;
  }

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

function assertAppCheckProjectNumber(runtimeEnvironment: RuntimeEnvironment) {
  if (runtimeEnvironment.appCheck.required && !runtimeEnvironment.appCheck.firebaseProjectNumber) {
    throw new Error(
      "App Check verification requires FIREBASE_PROJECT_NUMBER to be provided when APP_CHECK_REQUIRED is enabled.",
    );
  }
}

function assertRedisRateLimitConfig(runtimeEnvironment: RuntimeEnvironment) {
  if (
    runtimeEnvironment.rateLimit.redisRequired &&
    (!runtimeEnvironment.rateLimit.redisRestUrl || !runtimeEnvironment.rateLimit.redisRestToken)
  ) {
    throw new Error(
      "REDIS_RATE_LIMIT_REQUIRED requires both REDIS_REST_URL and REDIS_REST_TOKEN to be provided.",
    );
  }
}

function assertOperatorAuthConfig(runtimeEnvironment: RuntimeEnvironment) {
  if (
    runtimeEnvironment.operatorAuth.required &&
    !runtimeEnvironment.operatorAuth.firebaseProjectId
  ) {
    throw new Error(
      "Operator auth requires FIREBASE_PROJECT_ID to be provided when FIREBASE_AUTH_REQUIRED is enabled.",
    );
  }
}

function assertProductionAppCheckSiteKey(runtimeEnvironment: RuntimeEnvironment) {
  if (
    runtimeEnvironment.appEnv === "production" &&
    runtimeEnvironment.appCheck.required &&
    !runtimeEnvironment.appCheck.siteKey
  ) {
    throw new Error(
      "Production App Check verification requires NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY to be provided.",
    );
  }
}

function assertPublicOrigin(runtimeEnvironment: RuntimeEnvironment) {
  if (!runtimeEnvironment.publicOrigin && runtimeEnvironment.appEnv !== "production") {
    return;
  }

  if (!runtimeEnvironment.publicOrigin) {
    throw new Error("Production requires PUBLIC_ORIGIN to be provided.");
  }

  try {
    new URL(runtimeEnvironment.publicOrigin);
  } catch {
    throw new Error("PUBLIC_ORIGIN must be a valid URL when provided.");
  }
}

function assertAllowedOrigins(runtimeEnvironment: RuntimeEnvironment) {
  for (const origin of runtimeEnvironment.allowedOrigins) {
    try {
      new URL(origin);
    } catch {
      throw new Error(`ALLOWED_ORIGINS contains an invalid URL: ${origin}`);
    }
  }
}

function assertClientIdentityConfig(runtimeEnvironment: RuntimeEnvironment) {
  const signedEdgeValues = [
    runtimeEnvironment.clientIdentity.edgeClientIpHeader,
    runtimeEnvironment.clientIdentity.edgeClientIpSignatureHeader,
    runtimeEnvironment.clientIdentity.edgeClientIpSignatureSecret,
  ];
  const signedEdgeValueCount = signedEdgeValues.filter(Boolean).length;

  if (signedEdgeValueCount > 0 && signedEdgeValueCount < signedEdgeValues.length) {
    throw new Error(
      "Signed edge client identity requires EDGE_CLIENT_IP_HEADER, EDGE_CLIENT_IP_SIGNATURE_HEADER, and EDGE_CLIENT_IP_SIGNATURE_SECRET together.",
    );
  }

  if (
    runtimeEnvironment.appEnv === "production" &&
    !runtimeEnvironment.trustedProxy &&
    signedEdgeValueCount !== signedEdgeValues.length
  ) {
    throw new Error(
      "Production requires either TRUST_PROXY=true or signed edge client identity headers.",
    );
  }
}

export function validateRuntimeEnvironment(
  runtimeEnvironment: RuntimeEnvironment = getRuntimeEnvironment(),
) {
  assertProductionGeminiKey(runtimeEnvironment);
  assertProductionFirebaseConfig(runtimeEnvironment);
  assertAppCheckProjectNumber(runtimeEnvironment);
  assertRedisRateLimitConfig(runtimeEnvironment);
  assertOperatorAuthConfig(runtimeEnvironment);
  assertProductionAppCheckSiteKey(runtimeEnvironment);
  assertPublicOrigin(runtimeEnvironment);
  assertAllowedOrigins(runtimeEnvironment);
  assertClientIdentityConfig(runtimeEnvironment);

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
