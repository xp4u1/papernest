import { NextApiRequest, NextApiResponse } from "next";

// Funktion zum Austausch des Authorization-Codes gegen ein Access-Token
async function exchangeCodeForToken(code: string, redirectUri: string) {
  const params = new URLSearchParams({
    code,
    client_id: process.env.GOOGLE_CLIENT_ID || "",
    client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  });

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });
  if (!response.ok) throw new Error("Token-Austausch fehlgeschlagen");
  return response.json();
}

// Funktion zum Abrufen von Benutzerinformationen von Google
async function fetchUserInfo(accessToken: string) {
  const response = await fetch(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
  if (!response.ok)
    throw new Error("Benutzerinformation abrufen fehlgeschlagen");
  return response.json();
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  const { code, state } = req.query as { code?: string; state?: string };

  // Extrahiere den gespeicherten State-Token aus den Cookies
  const cookieState = (req.headers.cookie || "")
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith("oauth_state="))
    ?.split("=")[1];

  // Validiere den State-Token für Sicherheit (CSRF-Schutz)
  if (!code || !state || !cookieState || cookieState !== state) {
    return res.status(400).send("Ungültiger State oder Code fehlt");
  }

  const redirectUri = `${process.env.BETTER_AUTH_URL || "http://localhost:3000"}/api/auth/callback/google`;
  try {
    // Tausche den Code gegen ein Access-Token ein
    const tokenResponse = await exchangeCodeForToken(code, redirectUri);
    // Rufe Benutzerinformationen ab
    const userInfo = await fetchUserInfo(tokenResponse.access_token);

    // Setze ein Authentifizierungs-Cookie mit Benutzerinformationen
    // HINWEIS: Für Production sollte hier eine sichere Session verwendet werden
    const authPayload = Buffer.from(
      JSON.stringify({ sub: userInfo.sub, email: userInfo.email }),
    ).toString("base64");
    res.setHeader(
      "Set-Cookie",
      `auth=${authPayload}; Path=/; HttpOnly; SameSite=Lax`,
    );

    // Leite zur geschützten Seite weiter
    res.redirect("/protected");
  } catch (error) {
    console.error("OAuth-Callback-Fehler:", error);
    res.status(500).send("OAuth-Callback-Fehler");
  }
}
