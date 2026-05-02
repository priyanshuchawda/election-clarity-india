export type OperatorAuthDependencies = {
  fetchImpl?: typeof fetch;
  now?: () => number;
};

export type OperatorRole = "operator" | "admin";

export type AuthorizedOperator = {
  actor: string;
  email: string | null;
  role: OperatorRole;
  uid: string;
};

export type FirebaseTokenPayload = {
  aud?: string;
  auth_time?: number;
  email?: string;
  exp?: number;
  iat?: number;
  iss?: string;
  sub?: string;
  user_id?: string;
};
