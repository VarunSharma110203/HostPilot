import crypto from "node:crypto";

const SWIGGY_BASE_URL = "https://mcp.swiggy.com";
const SWIGGY_SCOPE = "mcp:tools mcp:resources mcp:prompts";
const COOKIE_PREFIX = "hostpilot_swiggy";

let cachedClientId: string | null = null;

export function getSwiggyRedirectUri() {
  return process.env.SWIGGY_REDIRECT_URI || "http://localhost:3000/api/auth/swiggy/callback";
}

export function getSwiggyReturnTo() {
  return process.env.SWIGGY_RETURN_TO || "/plan";
}

export function getSwiggyAuthCookieNames() {
  return {
    state: `${COOKIE_PREFIX}_state`,
    verifier: `${COOKIE_PREFIX}_verifier`,
    returnTo: `${COOKIE_PREFIX}_return_to`,
    token: `${COOKIE_PREFIX}_token`,
    expiresAt: `${COOKIE_PREFIX}_expires_at`,
    clientId: `${COOKIE_PREFIX}_client_id`,
  };
}

export async function getSwiggyClientId() {
  if (process.env.SWIGGY_CLIENT_ID) return process.env.SWIGGY_CLIENT_ID;
  if (cachedClientId) return cachedClientId;

  const response = await fetch(`${SWIGGY_BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_name: "HostPilot",
      redirect_uris: [getSwiggyRedirectUri()],
      grant_types: ["authorization_code"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    }),
  });

  if (!response.ok) {
    throw new Error(`Swiggy dynamic client registration failed (${response.status})`);
  }

  const data = (await response.json()) as { client_id?: string };
  if (!data.client_id) {
    throw new Error("Swiggy registration response did not include client_id");
  }

  cachedClientId = data.client_id;
  return data.client_id;
}

export function createPkcePair() {
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
  const state = crypto.randomBytes(16).toString("base64url");
  return { verifier, challenge, state };
}

export async function buildSwiggyAuthorizeUrl(returnTo: string) {
  const clientId = await getSwiggyClientId();
  const { verifier, challenge, state } = createPkcePair();
  const redirectUri = getSwiggyRedirectUri();
  const authorizeUrl = new URL(`${SWIGGY_BASE_URL}/auth/authorize`);
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("client_id", clientId);
  authorizeUrl.searchParams.set("redirect_uri", redirectUri);
  authorizeUrl.searchParams.set("code_challenge", challenge);
  authorizeUrl.searchParams.set("code_challenge_method", "S256");
  authorizeUrl.searchParams.set("state", state);
  authorizeUrl.searchParams.set("scope", SWIGGY_SCOPE);

  return {
    authorizeUrl: authorizeUrl.toString(),
    verifier,
    state,
    clientId,
    redirectUri,
    returnTo,
  };
}

export async function exchangeSwiggyCode(input: {
  code: string;
  verifier: string;
  redirectUri: string;
}) {
  const clientId = await getSwiggyClientId();
  const response = await fetch(`${SWIGGY_BASE_URL}/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "authorization_code",
      code: input.code,
      code_verifier: input.verifier,
      redirect_uri: input.redirectUri,
      client_id: clientId,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Swiggy token exchange failed (${response.status}): ${body}`);
  }

  return response.json() as Promise<{
    access_token: string;
    token_type: string;
    expires_in: number;
    scope?: string;
  }>;
}
