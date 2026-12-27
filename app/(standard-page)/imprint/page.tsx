import { OPERATOR } from "@/lib/legal";

/** Imprint (`/imprint`) with the operator details required by German law. */
export default function ImprintPage() {
  return (
    <article className="max-w-2xl space-y-4 text-sm">
      <h1 className="text-2xl font-semibold font-heading">Impressum</h1>

      <section>
        <h2 className="font-semibold mt-6 mb-1">Angaben gemäß § 5 DDG</h2>
        <p>
          {OPERATOR.name}
          <br />
          {OPERATOR.company}
          <br />
          {OPERATOR.street}
          <br />
          {OPERATOR.city}
        </p>
      </section>

      <section>
        <h2 className="font-semibold mt-6 mb-1">Kontakt</h2>
        <p>
          Telefon: {OPERATOR.phone}
          <br />
          E-Mail: {OPERATOR.email}
        </p>
      </section>

      <section>
        <h2 className="font-semibold mt-6 mb-1">Umsatzsteuer-ID</h2>
        <p>
          Umsatzsteuer-Identifikationsnummer gemäß § 27 a Umsatzsteuergesetz:{" "}
          {OPERATOR.vatId}
        </p>
      </section>

      <section>
        <h2 className="font-semibold mt-6 mb-1">
          Redaktionelle Inhalte: verantwortlich nach § 18 Abs. 2 MStV
        </h2>
        <p>
          {OPERATOR.name}, {OPERATOR.street}, {OPERATOR.city}
        </p>
      </section>
    </article>
  );
}
