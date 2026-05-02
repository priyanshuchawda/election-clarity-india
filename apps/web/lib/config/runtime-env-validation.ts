import type { RuntimeEnvironment } from "./runtime-env";

function assertProductionGeminiKey(runtimeEnvironment: RuntimeEnvironment) {
  if (runtimeEnvironment.appEnv === "production" && !runtimeEnvironment.geminiApiKey) {
    throw new Error(
      "Production requires GEMINI_API_KEY to be provided via env or secret injection.",
    );
  }
}

function assertGeminiModelChain(runtimeEnvironment: RuntimeEnvironment) {
  const { geminiModelChain } = runtimeEnvironment;

  if (geminiModelChain.length > 0 && geminiModelChain.length < 2) {
    throw new Error("GEMINI_MODEL_CHAIN must list at least primary and fallback models.");
  }

  if (new Set(geminiModelChain).size !== geminiModelChain.length) {
    throw new Error("GEMINI_MODEL_CHAIN must not contain duplicate model names.");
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

  if (
    runtimeEnvironment.appEnv === "production" &&
    runtimeEnvironment.operatorAuth.required &&
    !runtimeEnvironment.operatorAuth.firestoreRulesRequired
  ) {
    throw new Error(
      "Production operator auth requires FIRESTORE_RULES_REQUIRED=true after deploying locked Firestore rules.",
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

export function validateRuntimeEnvironmentConfig(runtimeEnvironment: RuntimeEnvironment) {
  assertProductionGeminiKey(runtimeEnvironment);
  assertGeminiModelChain(runtimeEnvironment);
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
