import { AssistantRouteError } from "@/lib/assistant/request-guards";
import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";
import {
  resetOperatorAuthJwksCacheForTests,
  verifyFirebaseJwt,
} from "@/lib/security/operator-auth-jwt";
import { getOperatorRoleFromFirestore } from "@/lib/security/operator-auth-roles";
import {
  readBearerToken,
  validateBearerToken,
  validateJwtHeader,
} from "@/lib/security/operator-auth-token";

import type {
  AuthorizedOperator,
  FirebaseTokenPayload,
  OperatorAuthDependencies,
  OperatorRole,
} from "./operator-auth-types";

const HTTP_FORBIDDEN = 403;
const HTTP_INTERNAL_ERROR = 500;
const HTTP_SERVICE_UNAVAILABLE = 503;

export type { AuthorizedOperator, OperatorRole } from "./operator-auth-types";
export { resetOperatorAuthJwksCacheForTests };

function checkOperatorPermissions(
  role: OperatorRole | null,
  allowedRoles?: OperatorRole[],
): asserts role is OperatorRole {
  if (!role) {
    throw new AssistantRouteError(
      HTTP_FORBIDDEN,
      "operator_forbidden",
      "Operator privileges are required.",
    );
  }
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    throw new AssistantRouteError(
      HTTP_FORBIDDEN,
      "operator_forbidden",
      "Operator role does not have required permissions.",
    );
  }
}

function assertOperatorAuthConfigured(
  required: boolean,
  firebaseProjectId: string | null,
): asserts firebaseProjectId is string {
  if (!required)
    throw new AssistantRouteError(
      HTTP_SERVICE_UNAVAILABLE,
      "operator_auth_disabled",
      "Operator authentication is not enabled.",
    );

  if (!firebaseProjectId)
    throw new AssistantRouteError(
      HTTP_INTERNAL_ERROR,
      "operator_auth_not_configured",
      "FIREBASE_PROJECT_ID is required for operator auth.",
    );
}

async function authenticateOperatorToken({
  request,
  firebaseProjectId,
  dependencies,
}: {
  request: Request;
  firebaseProjectId: string;
  dependencies: OperatorAuthDependencies;
}) {
  const { token, headerSegment, payloadSegment } = validateBearerToken(readBearerToken(request));
  const header = validateJwtHeader(headerSegment);
  const { payload, uid } = await verifyFirebaseJwt({
    token,
    header,
    payloadSegment,
    projectId: firebaseProjectId,
    dependencies,
  });

  return { payload, token, uid };
}

function buildAuthorizedOperator(payload: FirebaseTokenPayload, uid: string, role: OperatorRole) {
  return {
    actor: payload.email ?? uid,
    email: payload.email ?? null,
    role,
    uid,
  };
}

export async function requireAuthorizedOperator(
  request: Request,
  options: {
    allowedRoles?: OperatorRole[];
    dependencies?: OperatorAuthDependencies;
  } = {},
): Promise<AuthorizedOperator> {
  const {
    operatorAuth: { required, firebaseProjectId, roleCollection },
  } = getValidatedRuntimeEnvironment();
  assertOperatorAuthConfigured(required, firebaseProjectId);
  const dependencies = options.dependencies ?? {};
  const { payload, token, uid } = await authenticateOperatorToken({
    request,
    firebaseProjectId,
    dependencies,
  });

  const fetchImpl = dependencies.fetchImpl ?? fetch;
  const role = await getOperatorRoleFromFirestore({
    projectId: firebaseProjectId,
    uid,
    idToken: token,
    roleCollection,
    fetchImpl,
  });

  checkOperatorPermissions(role, options.allowedRoles);

  return buildAuthorizedOperator(payload, uid, role);
}
