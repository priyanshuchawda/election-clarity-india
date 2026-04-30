import { GET } from "@/app/api/health/route";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";

describe("health route", () => {
  const envSnapshot = {
    appEnv: process.env.NEXT_PUBLIC_APP_ENV,
    geminiApiKey: process.env.GEMINI_API_KEY,
    publicOrigin: process.env.PUBLIC_ORIGIN,
    redisRestUrl: process.env.REDIS_REST_URL,
    redisRestToken: process.env.REDIS_REST_TOKEN,
    redisRateLimitRequired: process.env.REDIS_RATE_LIMIT_REQUIRED,
    appCheckRequired: process.env.APP_CHECK_REQUIRED,
    firebaseProjectNumber: process.env.FIREBASE_PROJECT_NUMBER,
    firebaseAppCheckSiteKey: process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY,
    firebaseApiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    firebaseAuthDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    firebaseProjectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    firebaseStorageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    firebaseMessagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    firebaseAppId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    firebaseMeasurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
    trustProxy: process.env.TRUST_PROXY,
  };

  afterEach(() => {
    process.env.NEXT_PUBLIC_APP_ENV = envSnapshot.appEnv;
    process.env.GEMINI_API_KEY = envSnapshot.geminiApiKey;
    process.env.PUBLIC_ORIGIN = envSnapshot.publicOrigin;
    process.env.REDIS_REST_URL = envSnapshot.redisRestUrl;
    process.env.REDIS_REST_TOKEN = envSnapshot.redisRestToken;
    process.env.REDIS_RATE_LIMIT_REQUIRED = envSnapshot.redisRateLimitRequired;
    process.env.APP_CHECK_REQUIRED = envSnapshot.appCheckRequired;
    process.env.FIREBASE_PROJECT_NUMBER = envSnapshot.firebaseProjectNumber;
    process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY = envSnapshot.firebaseAppCheckSiteKey;
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = envSnapshot.firebaseApiKey;
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = envSnapshot.firebaseAuthDomain;
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = envSnapshot.firebaseProjectId;
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = envSnapshot.firebaseStorageBucket;
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = envSnapshot.firebaseMessagingSenderId;
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = envSnapshot.firebaseAppId;
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID = envSnapshot.firebaseMeasurementId;
    process.env.TRUST_PROXY = envSnapshot.trustProxy;
    resetValidatedRuntimeEnvironmentForTests();
  });

  it("returns runtime readiness details", async () => {
    process.env.NEXT_PUBLIC_APP_ENV = "production";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.PUBLIC_ORIGIN = "https://example.com";
    process.env.REDIS_REST_URL = "https://example-redis.upstash.io";
    process.env.REDIS_REST_TOKEN = "token";
    process.env.REDIS_RATE_LIMIT_REQUIRED = "true";
    process.env.APP_CHECK_REQUIRED = "false";
    process.env.TRUST_PROXY = "true";
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "firebase-key";
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = "example.firebaseapp.com";
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "project-id";
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = "bucket.firebasestorage.app";
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = "123";
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = "1:123:web:abc";
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID = "G-TEST";

    const response = await GET();
    const payload = await response.json();

    expect(payload).toEqual({
      status: "ok",
    });
  });
});
