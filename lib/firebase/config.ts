import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

export function getFirebaseWebConfig(): FirebaseWebConfig | null {
  const runtimeEnvironment = getValidatedRuntimeEnvironment();

  const config = {
    apiKey: runtimeEnvironment.firebaseWebConfig.apiKey ?? "",
    authDomain: runtimeEnvironment.firebaseWebConfig.authDomain ?? "",
    projectId: runtimeEnvironment.firebaseWebConfig.projectId ?? "",
    storageBucket: runtimeEnvironment.firebaseWebConfig.storageBucket ?? "",
    messagingSenderId:
      runtimeEnvironment.firebaseWebConfig.messagingSenderId ?? "",
    appId: runtimeEnvironment.firebaseWebConfig.appId ?? "",
    measurementId: runtimeEnvironment.firebaseWebConfig.measurementId || undefined,
  };

  const requiredValues = [
    config.apiKey,
    config.authDomain,
    config.projectId,
    config.storageBucket,
    config.messagingSenderId,
    config.appId,
  ];

  return requiredValues.every(Boolean) ? config : null;
}
