import { NextResponse, type NextRequest } from "next/server";

const googleScriptSources = [
  "https://www.gstatic.com",
  "https://apis.google.com",
  "https://www.google.com",
  "https://www.recaptcha.net",
];

const googleConnectSources = [
  "https://firebaseinstallations.googleapis.com",
  "https://firebaseappcheck.googleapis.com",
  "https://firebaseremoteconfig.googleapis.com",
  "https://www.google-analytics.com",
  "https://region1.google-analytics.com",
  "https://analytics.google.com",
  "https://*.firebaseio.com",
  "wss://*.firebaseio.com",
];

function normalizeCsp(value: string) {
  return value.replace(/\s{2,}/g, " ").trim();
}

export function buildContentSecurityPolicy(nonce: string, environment = process.env.NODE_ENV) {
  const isDevelopment = environment === "development";

  return normalizeCsp(`
    default-src 'self';
    script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDevelopment ? " 'unsafe-eval'" : ""} ${googleScriptSources.join(" ")};
    style-src 'self' 'nonce-${nonce}'${isDevelopment ? " 'unsafe-inline'" : ""} https://fonts.googleapis.com;
    font-src 'self' https://fonts.gstatic.com;
    img-src 'self' data: blob: https://www.gstatic.com https://www.google.com https://www.google.co.in;
    connect-src 'self' ${googleConnectSources.join(" ")};
    frame-src https://www.google.com https://www.recaptcha.net;
    object-src 'none';
    frame-ancestors 'none';
    base-uri 'self';
    form-action 'self';
    upgrade-insecure-requests;
  `);
}

function generateNonce() {
  return btoa(crypto.randomUUID());
}

export function proxy(request: NextRequest) {
  const nonce = generateNonce();
  const contentSecurityPolicy = buildContentSecurityPolicy(nonce);
  const requestHeaders = new Headers(request.headers);

  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", contentSecurityPolicy);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  response.headers.set("Content-Security-Policy", contentSecurityPolicy);

  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
