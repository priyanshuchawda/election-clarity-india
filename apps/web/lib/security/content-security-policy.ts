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
