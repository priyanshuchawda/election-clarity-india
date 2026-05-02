import { AssistantRouteError } from "@/lib/assistant/request-guards";

import type { OperatorRole } from "./operator-auth-types";

const FIRESTORE_DATABASE_ID = "(default)";
const OPERATOR_ROLE_SET = new Set(["operator", "admin"] as const);

const HTTP_FORBIDDEN = 403;
const HTTP_BAD_GATEWAY = 502;

function extractRoleFromFields(fields: Record<string, unknown>): OperatorRole | null {
  const roleField = fields.role;
  const activeField = fields.active;
  const role =
    roleField && typeof roleField === "object" && "stringValue" in roleField
      ? (roleField.stringValue as string)
      : null;
  const isActive =
    activeField && typeof activeField === "object" && "booleanValue" in activeField
      ? activeField.booleanValue === true
      : false;

  if (!role || !isActive || !OPERATOR_ROLE_SET.has(role as OperatorRole)) {
    return null;
  }
  return role as OperatorRole;
}

function parseOperatorRole(payload: unknown): OperatorRole | null {
  if (!payload || typeof payload !== "object") return null;

  const fields = (payload as { fields?: Record<string, unknown> }).fields;
  if (!fields || typeof fields !== "object") return null;

  return extractRoleFromFields(fields);
}

async function fetchFirestoreDocument(
  projectId: string,
  uid: string,
  idToken: string,
  roleCollection: string,
  fetchImpl: typeof fetch,
): Promise<Response> {
  const collectionPath = encodeURIComponent(roleCollection);
  const firestoreUrl =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
    `/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}` +
    `/documents/${collectionPath}/${encodeURIComponent(uid)}`;

  try {
    return await fetchImpl(firestoreUrl, {
      headers: { authorization: `Bearer ${idToken}` },
    });
  } catch {
    throw new AssistantRouteError(
      HTTP_BAD_GATEWAY,
      "operator_auth_unavailable",
      "Unable to read operator role document.",
    );
  }
}

export async function getOperatorRoleFromFirestore({
  projectId,
  uid,
  idToken,
  roleCollection,
  fetchImpl,
}: {
  projectId: string;
  uid: string;
  idToken: string;
  roleCollection: string;
  fetchImpl: typeof fetch;
}) {
  const response = await fetchFirestoreDocument(projectId, uid, idToken, roleCollection, fetchImpl);

  if (response.status === HTTP_FORBIDDEN || response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new AssistantRouteError(
      HTTP_BAD_GATEWAY,
      "operator_auth_unavailable",
      "Unable to read operator role document.",
    );
  }

  return parseOperatorRole(await response.json());
}
