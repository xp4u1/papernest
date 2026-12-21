import { OPERATOR, PRIVACY_LAST_UPDATED } from "@/lib/legal";

/** Privacy policy (`/privacy`) for the data the app actually processes. */
export default function PrivacyPage() {
  return (
    <article className="max-w-2xl space-y-4 text-sm">
      <h1 className="text-2xl font-semibold font-heading">
        Datenschutzerklärung
      </h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Stand: {PRIVACY_LAST_UPDATED}
      </p>

      <section>
        <h2 className="font-semibold mt-6 mb-1">1. Verantwortlicher</h2>
        <p>
          Verantwortlicher im Sinne der Datenschutz-Grundverordnung (DSGVO) ist{" "}
          {OPERATOR.name} ({OPERATOR.company}), {OPERATOR.street},{" "}
          {OPERATOR.city}, Telefon: {OPERATOR.phone}, E-Mail: {OPERATOR.email}.
        </p>
      </section>

      <section>
        <h2 className="font-semibold mt-6 mb-1">2. Anmeldung über Discord</h2>
        <p>
          Die Anmeldung erfolgt über ein Discord-Konto. Dabei werden die
          Discord-Konto-ID, der Anzeigename, der Discord-Benutzername, die
          E-Mail-Adresse und das Profilbild verarbeitet, die Discord
          übermittelt. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO
          (Bereitstellung der Plattform).
        </p>
      </section>

      <section>
        <h2 className="font-semibold mt-6 mb-1">
          3. Sitzung, Cookie und Sicherheit
        </h2>
        <p>
          Nach der Anmeldung wird eine Sitzung mit IP-Adresse und Browserangabe
          (User-Agent) gespeichert, um Missbrauch erkennen zu können.
          Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (Sicherheit des
          Dienstes). Zur Anmeldung wird ein Sitzungs-Cookie gesetzt. Es ist für
          den Dienst technisch unbedingt erforderlich; eine Einwilligung nach §
          25 TDDDG ist daher nicht erforderlich. Cloudflare kann zur Abwehr von
          Angriffen ebenfalls technisch erforderliche Cookies setzen. Weitere
          Cookies werden nicht gesetzt.
        </p>
      </section>

      <section>
        <h2 className="font-semibold mt-6 mb-1">
          4. Von Nutzern eingestellte Inhalte
        </h2>
        <p>
          Bücherregal, Lesefortschritt, Bewertungen, Forumsbeiträge, Kommentare,
          Freundschaften, Erfahrungspunkte und Aktivitäten werden zur
          Bereitstellung des Dienstes verarbeitet (Art. 6 Abs. 1 lit. b DSGVO).
          Die Sichtbarkeit des Profils (öffentlich oder nur für Freunde)
          bestimmen Nutzer selbst. Beiträge und Aktivitäten können für andere
          Nutzer sichtbar sein. Events werden redaktionell durch den Betreiber
          eingestellt.
        </p>
      </section>

      <section>
        <h2 className="font-semibold mt-6 mb-1">5. Bücherdaten und Cover</h2>
        <p>
          Bei der Suche nach einer ISBN oder dem Anlegen eines Buches fragt der
          Server die Buchdaten bei OpenLibrary (openlibrary.org) ab; übermittelt
          wird nur die ISBN. Buchcover lädt der Browser des Nutzers direkt von
          covers.openlibrary.org (Internet Archive, USA); dabei erhält der
          Anbieter die IP-Adresse des Nutzers. Rechtsgrundlage ist Art. 6 Abs. 1
          lit. b bzw. lit. f DSGVO (Darstellung der Bücher).
        </p>
      </section>

      <section>
        <h2 className="font-semibold mt-6 mb-1">
          6. Profilbilder und Tracking
        </h2>
        <p>
          Profilbilder lädt der Browser des Nutzers direkt von Servern von
          Discord (Discord Inc., USA); dabei erhält Discord die IP-Adresse des
          Nutzers. Analyse-, Werbe- oder Tracking-Dienste werden nicht
          eingesetzt.
        </p>
      </section>

      <section>
        <h2 className="font-semibold mt-6 mb-1">
          7. Empfänger und Drittlandübermittlung
        </h2>
        <p>
          Discord verarbeitet Daten bei der Anmeldung und beim Laden von
          Profilbildern, OpenLibrary bei der Buchsuche und für Cover. Beide
          Anbieter können Daten in den USA verarbeiten.
        </p>
        <p className="mt-2">
          Hosting: Die Anwendung und die Datenbank werden auf einem Server der
          one.com Group AB bzw. one.com A/S (Dänemark/Schweden, EU) betrieben.
          Mit dem Anbieter besteht ein Vertrag zur Auftragsverarbeitung nach
          Art. 28 DSGVO.
        </p>
        <p className="mt-2">
          Cloudflare: Die Seite wird über Cloudflare, Inc. (USA) ausgeliefert,
          ein Content Delivery Network mit Schutzfunktionen. Sämtliche Aufrufe
          laufen über dessen Server. Dabei werden technisch bedingt IP-Adresse,
          Browserangaben, Zeitpunkt und aufgerufene Adresse verarbeitet, um
          Angriffe abzuwehren und die Seite auszuliefern. Rechtsgrundlage ist
          Art. 6 Abs. 1 lit. f DSGVO (sichere und performante Bereitstellung).
          Die Übermittlung in die USA erfolgt auf Grundlage des
          Angemessenheitsbeschlusses zum EU-US Data Privacy Framework bzw. von
          Standardvertragsklauseln.
        </p>
      </section>

      <section>
        <h2 className="font-semibold mt-6 mb-1">8. Speicherdauer</h2>
        <p>
          Sitzungen werden nach Ablauf ihrer Gültigkeit gelöscht. Kontodaten und
          Inhalte werden gespeichert, solange das Konto besteht. Nutzer können
          ihr Konto jederzeit selbst unter „Einstellungen“ löschen; dabei werden
          sämtliche Daten unwiderruflich entfernt. Datenbanksicherungen werden
          regelmäßig überschrieben, sodass gelöschte Daten dort nach Ablauf der
          Aufbewahrungszeit entfallen. Server-Logdaten (u. a. IP-Adresse,
          Zeitpunkt, aufgerufene Adresse) werden bei one.com und Cloudflare nur
          kurzzeitig gespeichert, in der Regel für wenige Tage bis Wochen.
        </p>
      </section>

      <section>
        <h2 className="font-semibold mt-6 mb-1">
          9. Rechte der betroffenen Personen
        </h2>
        <p>
          Betroffenen Personen stehen die Rechte auf Auskunft (Art. 15 DSGVO),
          Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der
          Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) sowie
          Widerspruch gegen Verarbeitungen auf Grundlage berechtigter Interessen
          (Art. 21) zu. Anfragen sind an {OPERATOR.email} zu richten. Zudem
          besteht das Recht zur Beschwerde bei einer
          Datenschutz-Aufsichtsbehörde (Art. 77 DSGVO).
        </p>
      </section>
    </article>
  );
}
