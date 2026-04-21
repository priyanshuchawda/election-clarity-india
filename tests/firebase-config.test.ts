import { getFirebaseWebConfig } from "@/lib/firebase/config";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";

describe("firebase web config", () => {
  const envSnapshot = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
  };

  afterEach(() => {
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = envSnapshot.apiKey;
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = envSnapshot.authDomain;
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = envSnapshot.projectId;
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = envSnapshot.storageBucket;
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID =
      envSnapshot.messagingSenderId;
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = envSnapshot.appId;
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID = envSnapshot.measurementId;
    resetValidatedRuntimeEnvironmentForTests();
  });

  it("returns null when required firebase values are missing", () => {
    delete process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    delete process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;

    expect(getFirebaseWebConfig()).toBeNull();
  });

  it("returns the web config when required values exist", () => {
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "key";
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = "example.firebaseapp.com";
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "project-id";
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = "bucket.firebasestorage.app";
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = "123456";
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = "1:123:web:abc";
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID = "G-TEST";

    expect(getFirebaseWebConfig()).toEqual({
      apiKey: "key",
      authDomain: "example.firebaseapp.com",
      projectId: "project-id",
      storageBucket: "bucket.firebasestorage.app",
      messagingSenderId: "123456",
      appId: "1:123:web:abc",
      measurementId: "G-TEST",
    });
  });
});
