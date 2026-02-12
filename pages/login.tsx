"use client";

import React from "react";

const LoginPage = () => {
  // Handler für Google-Anmeldung
  const handleGoogleSignIn = () => {
    window.location.href = "/api/auth/sign-in/google";
  };

  // Handler für Test-Anmeldung (ohne Google OAuth aber bitte trotzdem zum testen drinnen lassen nicht alle müssen ihr Google Konto hinzufügen :)
  const handleTestSignIn = () => {
    fetch("/api/login", { method: "POST" }).then(() => {
      window.location.href = "/protected";
    });
  };

  return (
    <div
      style={{ maxWidth: "400px", margin: "50px auto", textAlign: "center" }}
    >
      <h1>Anmeldung</h1>

      <div style={{ marginBottom: "20px" }}>
        <button
          onClick={handleGoogleSignIn}
          style={{
            padding: "10px 20px",
            fontSize: "16px",
            backgroundColor: "#4285F4",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
            width: "100%",
            marginBottom: "10px",
          }}
        >
          Mit Google anmelden
        </button>
      </div>

      <hr />

      <div style={{ marginTop: "20px" }}>
        <p>Oder Test-Konto verwenden:</p>
        <button
          onClick={handleTestSignIn}
          style={{
            padding: "10px 20px",
            fontSize: "16px",
            backgroundColor: "#666",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
            width: "100%",
          }}
        >
          Test-Anmeldung (ohne Google)
        </button>
      </div>

      <hr />

      <p style={{ fontSize: "12px", color: "#666", marginTop: "20px" }}>
        <strong>Setup:</strong> Füge Google OAuth-Anmeldedaten zu{" "}
        <code>.env.local</code> hinzu:
      </p>
      <pre
        style={{
          backgroundColor: "#f5f5f5",
          padding: "10px",
          borderRadius: "4px",
          textAlign: "left",
          fontSize: "12px",
        }}
      >
        {`GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
BETTER_AUTH_SECRET=...`}
      </pre>
    </div>
  );
};

export default LoginPage;
