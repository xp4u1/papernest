import { NextApiRequest, NextApiResponse } from "next";
import { randomBytes } from "crypto";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  // Generiere einen zufälligen State-Token für Sicherheit
  const stateToken = randomBytes(16).toString("hex");
  const redirectUri = `${process.env.BETTER_AUTH_URL || "http://localhost:3000"}/api/auth/callback/google`;

  // Konstruiere die Google OAuth URL mit allen erforderlichen Parametern
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || "",
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    include_granted_scopes: "true",
    state: stateToken,
    prompt: "consent",
  });

  // Speichere den State-Token im Cookie für Validierung beim Callback
  res.setHeader(
    "Set-Cookie",
    `oauth_state=${stateToken}; Path=/; HttpOnly; SameSite=Lax`,
  );
  // Leite zur Google-Anmeldung weiter
  res.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
  );
}
