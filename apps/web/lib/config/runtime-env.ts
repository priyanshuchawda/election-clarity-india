import {
  normalizeOptionalValue,
  parseBooleanEnvValue,
  parseCsvEnvValue,
  parsePositiveIntegerEnvValue,
} from "./runtime-env-parsing";
import { validateRuntimeEnvironmentConfig } from "./runtime-env-validation";

export interface RuntimeEnvironment {
  appEnv: "development" | "production" | "test";
  geminiApiKey: string | null;
  geminiGoogleSearchGroundingEnabled: boolean;
  geminiModelChain: string[];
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
    firestoreRulesRequired: boolean;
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

function resolveAppEnv() {
  const appEnvRaw = process.env.NEXT_PUBLIC_APP_ENV?.trim();
  return appEnvRaw === "production" || appEnvRaw === "test" ? appEnvRaw : "development";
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
    appEnv === "production",
    "REDIS_RATE_LIMIT_REQUIRED",
  );
  const redisRequired = redisRequiredOverride;
  const operatorAuthRequired = parseBooleanEnvValue(
    process.env.FIREBASE_AUTH_REQUIRED,
    false,
    "FIREBASE_AUTH_REQUIRED",
  );
  const firestoreRulesRequired = parseBooleanEnvValue(
    process.env.FIRESTORE_RULES_REQUIRED,
    false,
    "FIRESTORE_RULES_REQUIRED",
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
    geminiModelChain: parseCsvEnvValue(process.env.GEMINI_MODEL_CHAIN),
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
      firestoreRulesRequired,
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

export function validateRuntimeEnvironment(
  runtimeEnvironment: RuntimeEnvironment = getRuntimeEnvironment(),
) {
  return validateRuntimeEnvironmentConfig(runtimeEnvironment);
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
