import { choices, money, price, reference, type Selection } from './content';
import { endpoint, netlifyForms } from './requests';

export default function EnquirySheet() {
  const fields = (
    <>
      <label htmlFor="sheet-reference">Preferred reference</label>
      <select id="sheet-reference" name="configuration">
        {choices[0].items.map((material, caseIndex) => (
          <optgroup key={material} label={material}>
            {choices[1].items.flatMap((dial, dialIndex) =>
              choices[2].items.map((strap, strapIndex) => {
                const selection: Selection = [caseIndex, dialIndex, strapIndex];
                const description = `${reference(selection)} · ${material} / ${dial} / ${strap} · ${money(price(selection))} USD`;
                return (
                  <option key={reference(selection)} value={description}>
                    {description}
                  </option>
                );
              }),
            )}
          </optgroup>
        ))}
      </select>
      <label htmlFor="sheet-intent">Enquiry type</label>
      <select id="sheet-intent" name="intent">
        <option>Edition reservation</option>
        <option>Private viewing</option>
      </select>
      <label htmlFor="sheet-email">Email address</label>
      <input id="sheet-email" type="email" name="email" autoComplete="email" required />
      <label htmlFor="viewing">Private viewing preference (optional)</label>
      <select id="viewing" name="viewing">
        <option value="">Arrange by email</option>
        <option>Weekday morning</option>
        <option>Weekday afternoon</option>
        <option>Saturday by appointment</option>
      </select>
    </>
  );
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Atelier enquiry sheet — Halden &amp; Voss</title>
        <link rel="icon" href="/mark.svg" type="image/svg+xml" />
        <link rel="stylesheet" href="/enquiry.css" />
      </head>
      <body>
        <main>
          <a href="/#reserve">← Return to the edition</a>
          <header>
            <img src="/mark.svg" alt="" width="42" height="42" />
            <span>HALDEN &amp; VOSS · LE SENTIER</span>
          </header>
          <p className="folio">EDITION 01 / COLLECTOR CORRESPONDENCE</p>
          <h1>The enquiry sheet.</h1>
          <p>
            Calibre 01 Tourbillon · 88 numbered pieces. Each reference specifies one case, dial and
            strap. No deposit is taken online.
          </p>
          {endpoint ? (
            <form
              name="atelier-request"
              method="post"
              action={netlifyForms ? undefined : endpoint}
              data-netlify={netlifyForms ? 'true' : undefined}
            >
              <input type="hidden" name="form-name" value="atelier-request" />
              <input type="hidden" name="reference" value="" />
              <input type="hidden" name="price" value="" />
              {fields}
              <button type="submit">Send enquiry to the atelier</button>
            </form>
          ) : (
            <section aria-label="Personal enquiry worksheet">
              <p className="notice">
                Preview edition. Complete this sheet and use your browser’s Print or Save as PDF
                command for a personal copy. Nothing is sent or charged.
              </p>
              {fields}
            </section>
          )}
          <footer>HV–01 · Vallée de Joux, Switzerland</footer>
        </main>
      </body>
    </html>
  );
}
