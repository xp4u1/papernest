import { NextResponse, NextRequest } from "next/server";

// Proxy-Funktion zur Überprüfung der Authentifizierung
async function proxy(req: NextRequest) {
  // Überprüfe, ob ein Authentifizierungs-Cookie vorhanden ist
  const cookieHeader = req.headers.get("cookie") || "";
  if (!cookieHeader.includes("auth=")) {
    // Wenn nicht authentifiziert, leite zur Login-Seite weiter
    return NextResponse.redirect(new URL("/login", req.url));
  }
  // Benutzer ist authentifiziert, fahre fort
  return NextResponse.next();
}

export { proxy };

export const config = {
  matcher: ["/protected/:path*", "/api/protected/:path*"],
};
