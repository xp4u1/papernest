import { NextApiRequest, NextApiResponse } from "next";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  // Setze ein Test-Authentifizierungs-Cookie
  res.setHeader("Set-Cookie", "auth=test; Path=/; HttpOnly; SameSite=Lax");
  res.status(302).setHeader("Location", "/protected");
  res.end();
}
