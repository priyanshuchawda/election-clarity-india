import {
  requireAuthorizedOperator,
  resetOperatorAuthJwksCacheForTests,
} from "@/lib/security/operator-auth";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";

describe("operator auth malformed token handling", () => {
  const envSnapshot = {
    firebaseAuthRequired: process.env.FIREBASE_AUTH_REQUIRED,
    firebaseProjectId: process.env.FIREBASE_PROJECT_ID,
    operatorRoleCollection: process.env.OPERATOR_ROLE_COLLECTION,
  };

  afterEach(() => {
    process.env.FIREBASE_AUTH_REQUIRED = envSnapshot.firebaseAuthRequired;
    process.env.FIREBASE_PROJECT_ID = envSnapshot.firebaseProjectId;
    process.env.OPERATOR_ROLE_COLLECTION = envSnapshot.operatorRoleCollection;
    resetOperatorAuthJwksCacheForTests();
    resetValidatedRuntimeEnvironmentForTests();
  });

  it("rejects bearer tokens that are not JWT triples", async () => {
    process.env.FIREBASE_AUTH_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_ID = "demo-project";
    resetValidatedRuntimeEnvironmentForTests();

    await expect(
      requireAuthorizedOperator(
        new Request("http://localhost/api/operator/session", {
          method: "GET",
          headers: {
            authorization: "Bearer not-a-jwt",
          },
        }),
      ),
    ).rejects.toMatchObject({
      code: "invalid_operator_token",
      statusCode: 401,
    });
  });
});
