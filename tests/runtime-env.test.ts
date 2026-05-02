import {
  getRuntimeEnvironment,
  resetValidatedRuntimeEnvironmentForTests,
  validateRuntimeEnvironment,
} from "@/lib/config/runtime-env";

describe("runtime environment validation", () => {
  const envSnapshot = {
    appEnv: process.env.NEXT_PUBLIC_APP_ENV,
    assistantMaxBodyBytes: process.env.ASSISTANT_MAX_BODY_BYTES,
    assistantRateLimitWindowMs: process.env.ASSISTANT_RATE_LIMIT_WINDOW_MS,
    assistantRateLimitMaxRequests: process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS,
    operatorRateLimitWindowMs: process.env.OPERATOR_RATE_LIMIT_WINDOW_MS,
    operatorRateLimitMaxRequests: process.env.OPERATOR_RATE_LIMIT_MAX_REQUESTS,
    redisRestUrl: process.env.REDIS_REST_URL,
    redisRestToken: process.env.REDIS_REST_TOKEN,
    redisRateLimitRequired: process.env.REDIS_RATE_LIMIT_REQUIRED,
    publicOrigin: process.env.PUBLIC_ORIGIN,
    trustProxy: process.env.TRUST_PROXY,
    edgeClientIpHeader: process.env.EDGE_CLIENT_IP_HEADER,
    edgeClientIpSignatureHeader: process.env.EDGE_CLIENT_IP_SIGNATURE_HEADER,
    edgeClientIpSignatureSecret: process.env.EDGE_CLIENT_IP_SIGNATURE_SECRET,
    geminiApiKey: process.env.GEMINI_API_KEY,
    geminiGoogleSearchGrounding: process.env.GEMINI_GOOGLE_SEARCH_GROUNDING,
    geminiModelChain: process.env.GEMINI_MODEL_CHAIN,
    firebaseAuthRequired: process.env.FIREBASE_AUTH_REQUIRED,
    firebaseProjectIdServer: process.env.FIREBASE_PROJECT_ID,
    operatorRoleCollection: process.env.OPERATOR_ROLE_COLLECTION,
    firestoreRulesRequired: process.env.FIRESTORE_RULES_REQUIRED,
    appCheckRequired: process.env.APP_CHECK_REQUIRED,
    appCheckAllowedAppIds: process.env.APP_CHECK_ALLOWED_APP_IDS,
    firebaseProjectNumber: process.env.FIREBASE_PROJECT_NUMBER,
    firebaseAppCheckSiteKey: process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY,
    firebaseApiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    firebaseAuthDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    firebaseProjectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    firebaseStorageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    firebaseMessagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    firebaseAppId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    firebaseMeasurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
  };

  afterEach(() => {
    process.env.NEXT_PUBLIC_APP_ENV = envSnapshot.appEnv;
    process.env.ASSISTANT_MAX_BODY_BYTES = envSnapshot.assistantMaxBodyBytes;
    process.env.ASSISTANT_RATE_LIMIT_WINDOW_MS = envSnapshot.assistantRateLimitWindowMs;
    process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS = envSnapshot.assistantRateLimitMaxRequests;
    process.env.OPERATOR_RATE_LIMIT_WINDOW_MS = envSnapshot.operatorRateLimitWindowMs;
    process.env.OPERATOR_RATE_LIMIT_MAX_REQUESTS = envSnapshot.operatorRateLimitMaxRequests;
    process.env.REDIS_REST_URL = envSnapshot.redisRestUrl;
    process.env.REDIS_REST_TOKEN = envSnapshot.redisRestToken;
    process.env.REDIS_RATE_LIMIT_REQUIRED = envSnapshot.redisRateLimitRequired;
    process.env.PUBLIC_ORIGIN = envSnapshot.publicOrigin;
    process.env.TRUST_PROXY = envSnapshot.trustProxy;
    process.env.EDGE_CLIENT_IP_HEADER = envSnapshot.edgeClientIpHeader;
    process.env.EDGE_CLIENT_IP_SIGNATURE_HEADER = envSnapshot.edgeClientIpSignatureHeader;
    process.env.EDGE_CLIENT_IP_SIGNATURE_SECRET = envSnapshot.edgeClientIpSignatureSecret;
    process.env.GEMINI_API_KEY = envSnapshot.geminiApiKey;
    process.env.GEMINI_GOOGLE_SEARCH_GROUNDING = envSnapshot.geminiGoogleSearchGrounding;
    process.env.GEMINI_MODEL_CHAIN = envSnapshot.geminiModelChain;
    process.env.FIREBASE_AUTH_REQUIRED = envSnapshot.firebaseAuthRequired;
    process.env.FIREBASE_PROJECT_ID = envSnapshot.firebaseProjectIdServer;
    process.env.OPERATOR_ROLE_COLLECTION = envSnapshot.operatorRoleCollection;
    process.env.FIRESTORE_RULES_REQUIRED = envSnapshot.firestoreRulesRequired;
    process.env.APP_CHECK_REQUIRED = envSnapshot.appCheckRequired;
    process.env.APP_CHECK_ALLOWED_APP_IDS = envSnapshot.appCheckAllowedAppIds;
    process.env.FIREBASE_PROJECT_NUMBER = envSnapshot.firebaseProjectNumber;
    process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY = envSnapshot.firebaseAppCheckSiteKey;
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = envSnapshot.firebaseApiKey;
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = envSnapshot.firebaseAuthDomain;
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = envSnapshot.firebaseProjectId;
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = envSnapshot.firebaseStorageBucket;
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = envSnapshot.firebaseMessagingSenderId;
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = envSnapshot.firebaseAppId;
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID = envSnapshot.firebaseMeasurementId;
    resetValidatedRuntimeEnvironmentForTests();
  });

  function setMinimalProductionEnvironment() {
    process.env.NEXT_PUBLIC_APP_ENV = "production";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.PUBLIC_ORIGIN = "https://example.com";
    process.env.TRUST_PROXY = "true";
    process.env.APP_CHECK_REQUIRED = "false";
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "firebase-key";
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = "example.firebaseapp.com";
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "project-id";
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = "bucket.firebasestorage.app";
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = "123";
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = "1:123:web:abc";
  }

  it("defaults to development mode when the app env is unset", () => {
    delete process.env.NEXT_PUBLIC_APP_ENV;

    expect(getRuntimeEnvironment().appEnv).toBe("development");
  });

  it("uses the default assistant request policy when env overrides are unset", () => {
    delete process.env.ASSISTANT_MAX_BODY_BYTES;
    delete process.env.ASSISTANT_RATE_LIMIT_WINDOW_MS;
    delete process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS;
    delete process.env.OPERATOR_RATE_LIMIT_WINDOW_MS;
    delete process.env.OPERATOR_RATE_LIMIT_MAX_REQUESTS;

    expect(getRuntimeEnvironment()).toMatchObject({
      assistantRequestPolicy: {
        maxBodyBytes: 4096,
        rateLimitWindowMs: 60000,
        rateLimitMaxRequests: 30,
      },
      operatorRequestPolicy: {
        rateLimitWindowMs: 60000,
        rateLimitMaxRequests: 60,
      },
    });
  });

  it("rejects invalid assistant request policy overrides", () => {
    process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS = "0";

    expect(() => validateRuntimeEnvironment()).toThrow(/ASSISTANT_RATE_LIMIT_MAX_REQUESTS/i);
  });

  it("parses Google Search grounding as an explicit opt-in", () => {
    process.env.GEMINI_GOOGLE_SEARCH_GROUNDING = "true";

    expect(getRuntimeEnvironment().geminiGoogleSearchGroundingEnabled).toBe(true);

    process.env.GEMINI_GOOGLE_SEARCH_GROUNDING = "sometimes";
    expect(() => getRuntimeEnvironment()).toThrow(/GEMINI_GOOGLE_SEARCH_GROUNDING/i);
  });

  it("parses and validates an explicit Gemini model chain", () => {
    process.env.GEMINI_MODEL_CHAIN = "gemini-3-flash-preview, gemini-3.1-flash-lite-preview";

    expect(getRuntimeEnvironment().geminiModelChain).toEqual([
      "gemini-3-flash-preview",
      "gemini-3.1-flash-lite-preview",
    ]);

    process.env.GEMINI_MODEL_CHAIN = "gemini-3-flash-preview";
    expect(() => validateRuntimeEnvironment()).toThrow(/GEMINI_MODEL_CHAIN/i);

    process.env.GEMINI_MODEL_CHAIN = "gemini-3-flash-preview,gemini-3-flash-preview";
    expect(() => validateRuntimeEnvironment()).toThrow(/duplicate model names/i);
  });

  it("rejects invalid operator request policy overrides", () => {
    process.env.OPERATOR_RATE_LIMIT_MAX_REQUESTS = "0";

    expect(() => validateRuntimeEnvironment()).toThrow(/OPERATOR_RATE_LIMIT_MAX_REQUESTS/i);
  });

  it("requires redis connection details when redis-backed limiter is marked required", () => {
    process.env.REDIS_RATE_LIMIT_REQUIRED = "true";
    delete process.env.REDIS_REST_URL;
    delete process.env.REDIS_REST_TOKEN;

    expect(() => validateRuntimeEnvironment()).toThrow(/REDIS_REST_URL|REDIS_REST_TOKEN/i);
  });

  it("requires production redis rate limiting by default", () => {
    setMinimalProductionEnvironment();
    delete process.env.REDIS_RATE_LIMIT_REQUIRED;
    delete process.env.REDIS_REST_URL;
    delete process.env.REDIS_REST_TOKEN;

    expect(getRuntimeEnvironment().rateLimit.redisRequired).toBe(true);
    expect(() => validateRuntimeEnvironment()).toThrow(/REDIS_REST_URL|REDIS_REST_TOKEN/i);
  });

  it("allows production to explicitly waive redis-backed rate limiting", () => {
    setMinimalProductionEnvironment();
    process.env.REDIS_RATE_LIMIT_REQUIRED = "false";
    delete process.env.REDIS_REST_URL;
    delete process.env.REDIS_REST_TOKEN;

    expect(getRuntimeEnvironment().rateLimit.redisRequired).toBe(false);
    expect(validateRuntimeEnvironment().rateLimit.redisRequired).toBe(false);
  });

  it("rejects production without a Gemini key", () => {
    process.env.NEXT_PUBLIC_APP_ENV = "production";
    process.env.TRUST_PROXY = "true";
    delete process.env.GEMINI_API_KEY;

    expect(() => validateRuntimeEnvironment()).toThrow(/GEMINI_API_KEY/i);
  });

  it("rejects production without the full firebase web config", () => {
    process.env.NEXT_PUBLIC_APP_ENV = "production";
    process.env.TRUST_PROXY = "true";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.FIREBASE_PROJECT_NUMBER = "1234567890";
    process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY = "site-key";
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "firebase-key";
    delete process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;

    expect(() => validateRuntimeEnvironment()).toThrow(/NEXT_PUBLIC_FIREBASE/i);
  });

  it("rejects app-check-required mode without project number", () => {
    process.env.APP_CHECK_REQUIRED = "true";
    delete process.env.FIREBASE_PROJECT_NUMBER;

    expect(() => validateRuntimeEnvironment()).toThrow(/FIREBASE_PROJECT_NUMBER/i);
  });

  it("rejects operator-auth-required mode without FIREBASE_PROJECT_ID", () => {
    process.env.FIREBASE_AUTH_REQUIRED = "true";
    delete process.env.FIREBASE_PROJECT_ID;

    expect(() => validateRuntimeEnvironment()).toThrow(/FIREBASE_PROJECT_ID/i);
  });

  it("requires an explicit Firestore rules deployment flag for production operator auth", () => {
    setMinimalProductionEnvironment();
    process.env.REDIS_REST_URL = "https://example-redis.upstash.io";
    process.env.REDIS_REST_TOKEN = "token";
    process.env.FIREBASE_AUTH_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_ID = "project-id";
    process.env.FIRESTORE_RULES_REQUIRED = "false";

    expect(() => validateRuntimeEnvironment()).toThrow(/FIRESTORE_RULES_REQUIRED/i);

    process.env.FIRESTORE_RULES_REQUIRED = "true";
    expect(validateRuntimeEnvironment().operatorAuth.firestoreRulesRequired).toBe(true);
  });

  it("rejects production app-check-required mode without site key", () => {
    process.env.NEXT_PUBLIC_APP_ENV = "production";
    process.env.TRUST_PROXY = "true";
    process.env.APP_CHECK_REQUIRED = "";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.PUBLIC_ORIGIN = "https://example.com";
    process.env.REDIS_REST_URL = "https://example-redis.upstash.io";
    process.env.REDIS_REST_TOKEN = "token";
    process.env.REDIS_RATE_LIMIT_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_NUMBER = "1234567890";
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "firebase-key";
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = "example.firebaseapp.com";
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "project-id";
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = "bucket.firebasestorage.app";
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = "123";
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = "1:123:web:abc";
    process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY = "";

    expect(() => validateRuntimeEnvironment()).toThrow(/NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY/i);
  });

  it("rejects partial signed edge client identity configuration", () => {
    process.env.EDGE_CLIENT_IP_HEADER = "x-edge-client-ip";
    delete process.env.EDGE_CLIENT_IP_SIGNATURE_HEADER;
    process.env.EDGE_CLIENT_IP_SIGNATURE_SECRET = "secret";

    expect(() => validateRuntimeEnvironment()).toThrow(/Signed edge client identity/i);
  });

  it("requires a trusted production client identity path", () => {
    process.env.NEXT_PUBLIC_APP_ENV = "production";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.PUBLIC_ORIGIN = "https://example.com";
    process.env.APP_CHECK_REQUIRED = "false";
    process.env.REDIS_REST_URL = "https://example-redis.upstash.io";
    process.env.REDIS_REST_TOKEN = "token";
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "firebase-key";
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = "example.firebaseapp.com";
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "project-id";
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = "bucket.firebasestorage.app";
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = "123";
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = "1:123:web:abc";
    delete process.env.TRUST_PROXY;
    delete process.env.EDGE_CLIENT_IP_HEADER;
    delete process.env.EDGE_CLIENT_IP_SIGNATURE_HEADER;
    delete process.env.EDGE_CLIENT_IP_SIGNATURE_SECRET;

    expect(() => validateRuntimeEnvironment()).toThrow(/Production requires either TRUST_PROXY/i);
  });

  it("accepts signed edge client identity as the production identity path", () => {
    process.env.NEXT_PUBLIC_APP_ENV = "production";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.PUBLIC_ORIGIN = "https://example.com";
    process.env.APP_CHECK_REQUIRED = "false";
    process.env.REDIS_REST_URL = "https://example-redis.upstash.io";
    process.env.REDIS_REST_TOKEN = "token";
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "firebase-key";
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = "example.firebaseapp.com";
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "project-id";
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = "bucket.firebasestorage.app";
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = "123";
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = "1:123:web:abc";
    process.env.TRUST_PROXY = "false";
    process.env.EDGE_CLIENT_IP_HEADER = "x-edge-client-ip";
    process.env.EDGE_CLIENT_IP_SIGNATURE_HEADER = "x-edge-client-ip-signature";
    process.env.EDGE_CLIENT_IP_SIGNATURE_SECRET = "secret";

    expect(validateRuntimeEnvironment()).toMatchObject({
      appEnv: "production",
      trustedProxy: false,
      clientIdentity: {
        edgeClientIpHeader: "x-edge-client-ip",
        edgeClientIpSignatureHeader: "x-edge-client-ip-signature",
      },
    });
  });

  it("accepts a full production configuration", () => {
    process.env.NEXT_PUBLIC_APP_ENV = "production";
    process.env.APP_CHECK_REQUIRED = "";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.PUBLIC_ORIGIN = "https://example.com";
    process.env.FIREBASE_AUTH_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_ID = "project-id";
    process.env.OPERATOR_ROLE_COLLECTION = "operator-roles";
    process.env.FIRESTORE_RULES_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_NUMBER = "1234567890";
    process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY = "site-key";
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "firebase-key";
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = "example.firebaseapp.com";
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "project-id";
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = "bucket.firebasestorage.app";
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = "123";
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = "1:123:web:abc";
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID = "G-TEST";
    process.env.OPERATOR_RATE_LIMIT_WINDOW_MS = "120000";
    process.env.OPERATOR_RATE_LIMIT_MAX_REQUESTS = "80";
    process.env.REDIS_REST_URL = "https://example-redis.upstash.io";
    process.env.REDIS_REST_TOKEN = "token";
    process.env.REDIS_RATE_LIMIT_REQUIRED = "true";
    process.env.TRUST_PROXY = "true";

    expect(validateRuntimeEnvironment()).toMatchObject({
      appEnv: "production",
      geminiApiKey: "test-key",
      publicOrigin: "https://example.com",
      trustedProxy: true,
      rateLimit: {
        redisRestUrl: "https://example-redis.upstash.io",
        redisRestToken: "token",
        redisRequired: true,
      },
      appCheck: {
        required: true,
      },
      operatorAuth: {
        required: true,
        firebaseProjectId: "project-id",
        roleCollection: "operator-roles",
      },
      operatorRequestPolicy: {
        rateLimitWindowMs: 120000,
        rateLimitMaxRequests: 80,
      },
      firebaseWebConfig: {
        projectId: "project-id",
      },
    });
  });
});
