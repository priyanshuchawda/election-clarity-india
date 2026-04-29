import { createHmac, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";

import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";
import { readFirstHeaderValue } from "@/lib/security/request-utils";

export type ClientIdentitySource = "signed_edge" | "trusted_proxy" | "unknown";

export interface ClientIdentity {
  key: string;
  ip: string | null;
  source: ClientIdentitySource;
}

const UNKNOWN_CLIENT_KEY = "unknown-client";
const HMAC_ALGORITHM = "sha256";
const HMAC_HEX_LENGTH = 64;

function normalizeClientIp(value: string | null) {
  const candidate = value?.trim();

  if (!candidate) {
    return null;
  }

  const withoutBrackets =
    candidate.startsWith("[") && candidate.includes("]")
      ? candidate.slice(1, candidate.indexOf("]"))
      : candidate;

  return isIP(withoutBrackets) ? withoutBrackets : null;
}

function normalizeSignature(signature: string | null) {
  const normalized = signature
    ?.trim()
    .replace(/^sha256=/i, "")
    .toLowerCase();

  if (!normalized || !/^[a-f0-9]+$/.test(normalized) || normalized.length !== HMAC_HEX_LENGTH) {
    return null;
  }

  return normalized;
}

function verifySignedClientIp({
  clientIp,
  signature,
  secret,
}: {
  clientIp: string;
  signature: string;
  secret: string;
}) {
  const expected = createHmac(HMAC_ALGORITHM, secret).update(clientIp).digest("hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  const signatureBuffer = Buffer.from(signature, "hex");

  return (
    expectedBuffer.length === signatureBuffer.length &&
    timingSafeEqual(expectedBuffer, signatureBuffer)
  );
}

function getSignedEdgeClientIp(request: Request) {
  const {
    clientIdentity: {
      edgeClientIpHeader,
      edgeClientIpSignatureHeader,
      edgeClientIpSignatureSecret,
    },
  } = getValidatedRuntimeEnvironment();

  if (!edgeClientIpHeader || !edgeClientIpSignatureHeader || !edgeClientIpSignatureSecret) {
    return null;
  }

  const clientIp = normalizeClientIp(readFirstHeaderValue(request, edgeClientIpHeader));
  const signature = normalizeSignature(readFirstHeaderValue(request, edgeClientIpSignatureHeader));

  if (!clientIp || !signature) {
    return null;
  }

  return verifySignedClientIp({
    clientIp,
    signature,
    secret: edgeClientIpSignatureSecret,
  })
    ? clientIp
    : null;
}

function getTrustedProxyClientIp(request: Request) {
  const { trustedProxy } = getValidatedRuntimeEnvironment();

  if (!trustedProxy) {
    return null;
  }

  return (
    normalizeClientIp(readFirstHeaderValue(request, "x-forwarded-for")) ??
    normalizeClientIp(readFirstHeaderValue(request, "x-real-ip"))
  );
}

export function getClientIdentity(request: Request): ClientIdentity {
  const signedEdgeIp = getSignedEdgeClientIp(request);

  if (signedEdgeIp) {
    return {
      key: signedEdgeIp,
      ip: signedEdgeIp,
      source: "signed_edge",
    };
  }

  const trustedProxyIp = getTrustedProxyClientIp(request);

  if (trustedProxyIp) {
    return {
      key: trustedProxyIp,
      ip: trustedProxyIp,
      source: "trusted_proxy",
    };
  }

  return {
    key: UNKNOWN_CLIENT_KEY,
    ip: null,
    source: "unknown",
  };
}
